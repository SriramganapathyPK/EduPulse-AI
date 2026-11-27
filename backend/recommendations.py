from typing import Any
from database import SUBJECT_COLUMNS

SUBJECT_ACTIVITIES = {
    "math_score": [
        "Complete 15 timed practice problems covering core formulas and error checks.",
        "Build a one-page formula & theorem summary sheet and re-solve past quiz mistakes.",
        "Attend peer problem-solving clinic or TA office hours for step-by-step derivations.",
    ],
    "science_score": [
        "Create visual concept maps linking principles to real-world lab experiments.",
        "Review lecture slides with active recall flashcards (20 terms per session).",
        "Work through 2 structured case/lab analysis questions with rubric self-grading.",
    ],
    "english_score": [
        "Draft a 300-word structured argument outline focusing on thesis clarity and transitions.",
        "Annotate 2 sample essays to identify strong evidence framing and concise phrasing.",
        "Practice timed reading comprehension and vocabulary-in-context drills.",
    ],
    "cs_score": [
        "Solve 3 incremental coding exercises and trace variable states by hand.",
        "Refactor one previous lab submission and write edge-case unit tests.",
        "Review algorithm complexity and data structure trade-offs with dry-run diagrams.",
    ],
    "history_score": [
        "Build a chronological timeline connecting cause-and-effect milestones.",
        "Summarize each chapter into 5 key primary-source takeaways using Cornell notes.",
        "Practice short-answer synthesis prompts comparing historical turning points.",
    ],
}


def build_student_recommendation(student: dict[str, Any], marks_threshold: float = 60.0, att_threshold: float = 75.0) -> dict[str, Any]:
    subject_scores = [
        {"key": col, "name": label, "score": float(student[col])}
        for col, label in SUBJECT_COLUMNS
    ]
    subject_scores.sort(key=lambda x: x["score"])

    weak_subjects = [s for s in subject_scores if s["score"] < 72.0]
    if not weak_subjects:
        # Even strong students get their lowest 2 subjects for targeted mastery
        weak_subjects = subject_scores[:2]
        focus_mode = "Growth & Mastery Optimization"
    else:
        focus_mode = "Targeted Academic Recovery"

    primary_subject = weak_subjects[0]
    secondary_subject = weak_subjects[1] if len(weak_subjects) > 1 else subject_scores[1]

    subject_recommendations = []
    for subj in weak_subjects[:3]:
        gap = round(max(0.0, 75.0 - subj["score"]), 1)
        priority = "Critical" if subj["score"] < marks_threshold else ("High" if subj["score"] < 72 else "Enrichment")
        subject_recommendations.append(
            {
                "subject": subj["name"],
                "current_score": subj["score"],
                "target_score": min(95.0, round(max(subj["score"] + 10.0, 75.0), 1)),
                "gap_to_target": gap,
                "priority": priority,
                "activities": SUBJECT_ACTIVITIES[subj["key"]],
            }
        )

    behavioral_actions = []
    att = float(student["attendance"])
    hrs = float(student["study_hours"])
    assign = float(student["assignments_completed"])
    lms = int(student["lms_logins"])

    if att < att_threshold:
        behavioral_actions.append(
            {
                "area": "Attendance Recovery",
                "metric": f"{att:.1f}% (below {att_threshold:.0f}% policy)",
                "action": "Commit to attending 100% of lectures for the next 3 weeks and check in with faculty advisor weekly.",
            }
        )
    if assign < 80:
        behavioral_actions.append(
            {
                "area": "Assignment Consistency",
                "metric": f"{assign:.1f}% completed",
                "action": "Break assignments into 45-minute milestones 48 hours before due dates to eliminate missed submissions.",
            }
        )
    if hrs < 12:
        behavioral_actions.append(
            {
                "area": "Study Volume",
                "metric": f"{hrs:.1f} hrs/week",
                "action": f"Gradually raise focused study time from {hrs:.1f} hrs to {min(20.0, round(hrs + 4.5, 1))} hrs/week using 50/10 Pomodoro blocks.",
            }
        )
    if lms < 6:
        behavioral_actions.append(
            {
                "area": "LMS Engagement",
                "metric": f"{lms} logins/week",
                "action": "Schedule a 15-minute daily LMS check-in to download lecture notes and complete formative quizzes.",
            }
        )
    if not behavioral_actions:
        behavioral_actions.append(
            {
                "area": "Habit Maintenance",
                "metric": f"{att:.1f}% attendance · {hrs:.1f} hrs/week",
                "action": "Maintain current attendance and study cadence; allocate 2 hrs/week to peer mentoring or stretch projects.",
            }
        )

    target_hours = min(24.0, round(max(hrs + 3.0, 12.0), 1))
    strongest_subject = subject_scores[-1]
    explanation_parts = [
        f"{student['name']} holds a {student['average_marks']:.1f}% average (Grade {student['grade']}, {student['risk_level']} Risk) across 5 core subjects.",
        f"Strongest area is {strongest_subject['name']} ({strongest_subject['score']:.0f}%), while {primary_subject['name']} ({primary_subject['score']:.0f}%) needs the most attention.",
    ]
    if att < att_threshold:
        explanation_parts.append(
            f"Attendance is {att:.1f}%, which is {att_threshold - att:.1f}% below the {att_threshold:.0f}% policy threshold."
        )
    else:
        explanation_parts.append(f"Attendance is steady at {att:.1f}% (above the {att_threshold:.0f}% threshold).")
    if hrs < 12:
        explanation_parts.append(
            f"Current self-study is {hrs:.1f} hrs/week; raising this toward {target_hours:.1f} hrs/week targets a +8 to +12 pt lift."
        )
    explanation = " ".join(explanation_parts)

    weekly_plan = [
        {
            "day": "Monday",
            "duration": "2.0 hrs",
            "focus": primary_subject["name"],
            "task": f"Core concept review + {SUBJECT_ACTIVITIES[primary_subject['key']][0]}",
        },
        {
            "day": "Tuesday",
            "duration": "2.0 hrs",
            "focus": secondary_subject["name"],
            "task": f"Guided practice + {SUBJECT_ACTIVITIES[secondary_subject['key']][0]}",
        },
        {
            "day": "Wednesday",
            "duration": "1.5 hrs",
            "focus": primary_subject["name"],
            "task": f"Error log review & office-hours prep ({SUBJECT_ACTIVITIES[primary_subject['key']][1]})",
        },
        {
            "day": "Thursday",
            "duration": "2.0 hrs",
            "focus": subject_scores[2]["name"],
            "task": "Assignment milestone completion and active recall flashcards",
        },
        {
            "day": "Friday",
            "duration": "1.5 hrs",
            "focus": secondary_subject["name"],
            "task": f"Timed mini-quiz + {SUBJECT_ACTIVITIES[secondary_subject['key']][1]}",
        },
        {
            "day": "Saturday",
            "duration": "2.5 hrs",
            "focus": f"{primary_subject['name']} & {secondary_subject['name']}",
            "task": "Mixed mock test simulation under exam timing + review missed items",
        },
        {
            "day": "Sunday",
            "duration": "1.0 hr",
            "focus": "Weekly Planning & LMS Sync",
            "task": "Check upcoming week deadlines, organize notes, and preview Monday's lecture slides",
        },
    ]

    return {
        "student_id": student["id"],
        "student_code": student["student_code"],
        "name": student["name"],
        "department": student["department"],
        "average_marks": student["average_marks"],
        "attendance": student["attendance"],
        "risk_level": student["risk_level"],
        "focus_mode": focus_mode,
        "explanation": explanation,
        "recommended_weekly_hours": target_hours,
        "weak_subjects": subject_recommendations,
        "behavioral_actions": behavioral_actions,
        "weekly_study_plan": weekly_plan,
    }
