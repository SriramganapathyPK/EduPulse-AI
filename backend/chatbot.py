import os
import re
from typing import Any
import httpx

from database import SUBJECT_COLUMNS, get_connection, get_settings_dict
from ml_engine import get_model_status
from recommendations import build_student_recommendation


def get_llm_config(conn) -> dict[str, Any]:
    settings = get_settings_dict(conn)
    gemini_key = os.getenv("GEMINI_API_KEY") or settings.get("gemini_api_key", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY") or settings.get("openai_api_key", "").strip()

    if gemini_key:
        return {"configured": True, "provider": "Gemini API", "key": gemini_key, "kind": "gemini"}
    if openai_key:
        return {"configured": True, "provider": "OpenAI API", "key": openai_key, "kind": "openai"}
    return {"configured": False, "provider": "Rule-Based Assistant (Demo Mode)", "key": "", "kind": "rule"}


def _build_cohort_snapshot(conn) -> dict[str, Any]:
    students = [dict(r) for r in conn.execute("SELECT * FROM students ORDER BY average_marks ASC").fetchall()]
    total = len(students)
    if total == 0:
        return {"total": 0, "students": []}

    avg_marks = round(sum(s["average_marks"] for s in students) / total, 1)
    avg_att = round(sum(s["attendance"] for s in students) / total, 1)
    at_risk = [s for s in students if s["risk_level"] == "High"]
    medium_risk = [s for s in students if s["risk_level"] == "Medium"]

    subject_avgs = []
    for col, label in SUBJECT_COLUMNS:
        val = round(sum(s[col] for s in students) / total, 1)
        subject_avgs.append({"key": col, "subject": label, "avg": val})
    subject_avgs.sort(key=lambda x: x["avg"])

    top_students = sorted(students, key=lambda x: x["average_marks"], reverse=True)[:3]

    return {
        "total": total,
        "avg_marks": avg_marks,
        "avg_attendance": avg_att,
        "at_risk": at_risk,
        "medium_risk": medium_risk,
        "subject_avgs": subject_avgs,
        "top_students": top_students,
        "students": students,
    }


def _find_mentioned_student(message: str, students: list[dict[str, Any]]) -> dict[str, Any] | None:
    lower = message.lower()
    code_match = re.search(r"stu-\d+", lower)
    if code_match:
        code = code_match.group(0).upper()
        for s in students:
            if s["student_code"].upper() == code:
                return s
    for s in students:
        full = s["name"].lower()
        first = full.split()[0]
        if full in lower or (len(first) >= 3 and re.search(rf"\b{re.escape(first)}\b", lower)):
            return s
    return None


def _rule_based_reply(message: str, snap: dict[str, Any], settings: dict[str, str]) -> tuple[str, list[str]]:
    if snap["total"] == 0:
        return (
            "There are currently no students in the database. Upload a CSV/Excel file or add a student from the Students page to get insights.",
            ["Go to Data Upload", "Add a Student"],
        )

    lower = message.lower()
    mentioned = _find_mentioned_student(message, snap["students"])

    if mentioned:
        rec = build_student_recommendation(
            mentioned,
            float(settings["at_risk_marks_threshold"]),
            float(settings["at_risk_attendance_threshold"]),
        )
        weak_str = ", ".join(f"{w['subject']} ({w['current_score']:.0f}%)" for w in rec["weak_subjects"][:2])
        if any(k in lower for k in ["plan", "schedule", "week", "study"]):
            plan_lines = "\n".join(
                f"- **{d['day']} ({d['duration']})**: {d['focus']} — {d['task']}"
                for d in rec["weekly_study_plan"][:4]
            )
            reply = (
                f"**Personalized Study Plan for {mentioned['name']} ({mentioned['student_code']})**\n"
                f"{rec['explanation']}\n\n"
                f"**Priority Subjects:** {weak_str} · **Target:** {rec['recommended_weekly_hours']} hrs/week\n\n"
                f"**Sample Weekly Schedule (Mon–Thu):**\n{plan_lines}\n\n"
                "Open **Study Plans** in the sidebar to view or print all 7 days."
            )
            return reply, [f"Explain {mentioned['name']}'s risk", "Who else is at high risk?"]

        reply = (
            f"**{mentioned['name']} ({mentioned['student_code']})** — {mentioned['department']}, Sem {mentioned['semester']}\n"
            f"- **Summary:** {rec['explanation']}\n"
            f"- **Study Habits:** {mentioned['study_hours']:.1f} hrs/wk · Assignments {mentioned['assignments_completed']:.0f}% · LMS {mentioned['lms_logins']} logins/wk\n"
            f"- **Priority Focus Subjects:** {weak_str}\n"
            f"- **Recommended Action:** {rec['behavioral_actions'][0]['action']} Target {rec['recommended_weekly_hours']} study hrs/week."
        )
        return reply, [f"Create a study plan for {mentioned['name']}", "Which students are at high risk?"]

    if any(k in lower for k in ["department", "dept", "computer science", "data science", "mathematics", "information tech"]):
        dept_stats: dict[str, list[dict[str, Any]]] = {}
        for s in snap["students"]:
            dept_stats.setdefault(s["department"], []).append(s)
        lines = []
        for dept, items in sorted(dept_stats.items()):
            avg_m = round(sum(i["average_marks"] for i in items) / len(items), 1)
            avg_a = round(sum(i["attendance"] for i in items) / len(items), 1)
            hr = sum(1 for i in items if i["risk_level"] == "High")
            lines.append(f"- **{dept}** ({len(items)} students): {avg_m}% avg marks, {avg_a}% attendance, {hr} high-risk")
        return (
            f"**Department Performance Breakdown ({snap['total']} students):**\n\n" + "\n".join(lines),
            ["Who is at high risk?", "Which subject has the lowest average?"],
        )

    if any(k in lower for k in ["attend", "absent", "class"]):
        att_thresh = float(settings["at_risk_attendance_threshold"])
        low_att = sorted([s for s in snap["students"] if s["attendance"] < att_thresh], key=lambda x: x["attendance"])
        lines = [
            f"- **{s['name']}** ({s['student_code']}): {s['attendance']:.1f}% attendance ({s['average_marks']:.1f}% marks)"
            for s in low_att[:6]
        ]
        reply = (
            f"**Attendance Watchlist (below {att_thresh:.0f}% policy):** {len(low_att)} of {snap['total']} students.\n"
            f"Cohort average attendance is **{snap['avg_attendance']}%**.\n\n"
            + ("\n".join(lines) if lines else "All students currently meet the attendance threshold.")
        )
        return reply, ["Who is at high risk?", "Show cohort overview"]

    if any(k in lower for k in ["risk", "struggl", "fail", "alert", "danger", "help"]):
        if not snap["at_risk"]:
            return (
                f"Good news: 0 out of {snap['total']} students are currently flagged as High Risk "
                f"(average marks {snap['avg_marks']}%, attendance {snap['avg_attendance']}%).",
                ["Show subject averages", "Show top performers"],
            )
        lines = [
            f"- **{s['name']}** ({s['student_code']}, {s['department']}): {s['average_marks']:.1f}% marks, {s['attendance']:.1f}% attendance"
            for s in snap["at_risk"][:6]
        ]
        reply = (
            f"There are **{len(snap['at_risk'])} High-Risk students** (and {len(snap['medium_risk'])} Medium-Risk) out of {snap['total']} total:\n\n"
            + "\n".join(lines)
            + "\n\nTip: Ask me about any specific student by name (e.g., *\"Create a plan for Noah Kim\"*) or visit **Recommendations** for full Mon–Sun schedules."
        )
        return reply, [f"Analyze {snap['at_risk'][0]['name']}", "Which subject has the lowest average?"]

    if any(k in lower for k in ["subject", "weak", "math", "science", "english", "computer", "history", "course"]):
        lines = [f"- **{s['subject']}**: {s['avg']:.1f}%" for s in snap["subject_avgs"]]
        weakest = snap["subject_avgs"][0]
        strongest = snap["subject_avgs"][-1]
        reply = (
            f"**Subject Performance Breakdown (Cohort of {snap['total']} students):**\n\n"
            + "\n".join(lines)
            + f"\n\nLowest average is **{weakest['subject']} ({weakest['avg']}%)**, while strongest is **{strongest['subject']} ({strongest['avg']}%)**. "
            "Consider scheduling a peer review clinic or targeted formative quiz for the lowest-scoring subject."
        )
        return reply, ["Who is at high risk?", "How accurate is the ML model?"]

    if any(k in lower for k in ["model", "ml", "predict", "accuracy", "leakage", "factor", "feature"]):
        ml_meta = get_model_status()
        m = ml_meta["metrics"]
        top_f = ml_meta["feature_importances"][0]
        reply = (
            f"**ML Predictor Status ({ml_meta['dataset_mode']}):**\n"
            f"- **Model:** {ml_meta['model_type']}\n"
            f"- **Classification Accuracy:** {m['accuracy']}% · **F1 Score:** {m['f1_score']}%\n"
            f"- **Score Regression R²:** {m['r2_score']} · **MAE:** {m['mae']} pts\n"
            f"- **Top Factor:** {top_f['label']} ({top_f['importance']}% importance)\n"
            f"- **Leakage Protection:** Current subject marks (`math_score`..`history_score`) are strictly excluded from input features."
        )
        return reply, ["Who is at high risk?", "Show cohort overview"]

    if any(k in lower for k in ["top", "best", "leader", "high", "summary", "overview", "how many", "stats"]):
        top_lines = [
            f"- **{s['name']}** ({s['department']}): {s['average_marks']:.1f}% ({s['grade']})"
            for s in snap["top_students"]
        ]
        reply = (
            f"**Cohort Summary ({snap['total']} students):**\n"
            f"- **Average Marks:** {snap['avg_marks']}% · **Average Attendance:** {snap['avg_attendance']}%\n"
            f"- **High Risk:** {len(snap['at_risk'])} · **Medium Risk:** {len(snap['medium_risk'])}\n\n"
            f"**Top Performers:**\n" + "\n".join(top_lines)
        )
        return reply, ["Who is at high risk?", "Which subject needs attention?"]

    return (
        f"I am running in **Rule-Based Demonstration Mode** (no LLM API key configured) using your live SQLite records ({snap['total']} students, {snap['avg_marks']}% avg marks).\n\n"
        "You can ask me about:\n"
        "- **At-risk students** (e.g., *\"Who is at high risk?\"*)\n"
        "- **Specific students** (e.g., *\"How is Noah Kim doing?\"*)\n"
        "- **Subject performance** (e.g., *\"Which subject has the lowest average?\"*)\n"
        "- **ML model metrics & factors** (e.g., *\"How accurate is the ML model?\"*)",
        ["Who is at high risk?", "Which subject has the lowest average?", "How accurate is the ML model?"],
    )


async def generate_chat_response(message: str) -> dict[str, Any]:
    conn = get_connection()
    try:
        settings = get_settings_dict(conn)
        llm_cfg = get_llm_config(conn)
        snap = _build_cohort_snapshot(conn)
    finally:
        conn.close()

    if not llm_cfg["configured"]:
        reply, suggestions = _rule_based_reply(message, snap, settings)
        return {
            "reply": reply,
            "mode": "rule-based",
            "provider": llm_cfg["provider"],
            "is_demo_mode": True,
            "suggestions": suggestions,
        }

    # Build grounded prompt with live SQLite summary
    at_risk_summary = ", ".join(
        f"{s['name']} ({s['average_marks']}% marks, {s['attendance']}% att)" for s in snap.get("at_risk", [])[:8]
    ) or "None"
    subj_summary = ", ".join(f"{s['subject']}: {s['avg']}%" for s in snap.get("subject_avgs", []))
    system_prompt = (
        "You are EduPulse AI Academic Advisor. Be concise, accurate, and actionable. "
        f"Live cohort stats: {snap.get('total', 0)} students, avg marks {snap.get('avg_marks', 0)}%, "
        f"avg attendance {snap.get('avg_attendance', 0)}%. "
        f"Subject averages: {subj_summary}. High-risk students: {at_risk_summary}."
    )

    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            if llm_cfg["kind"] == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={llm_cfg['key']}"
                payload = {
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\nUser question: {message}"}]}]
                }
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                url = "https://api.openai.com/v1/chat/completions"
                headers = {"Authorization": f"Bearer {llm_cfg['key']}"}
                payload = {
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": message},
                    ],
                    "temperature": 0.4,
                }
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = data["choices"][0]["message"]["content"]

        return {
            "reply": text,
            "mode": "llm",
            "provider": llm_cfg["provider"],
            "is_demo_mode": False,
            "suggestions": ["Who is at high risk?", "Suggest interventions for weakest subject"],
        }
    except Exception as exc:
        fallback_reply, suggestions = _rule_based_reply(message, snap, settings)
        return {
            "reply": f"*(LLM request failed: {exc.__class__.__name__}. Falling back to Rule-Based Assistant.)*\n\n{fallback_reply}",
            "mode": "rule-based-fallback",
            "provider": f"{llm_cfg['provider']} (Fallback to Rule-Based)",
            "is_demo_mode": True,
            "suggestions": suggestions,
        }
