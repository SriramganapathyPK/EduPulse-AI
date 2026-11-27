import io
from typing import Any, Optional
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from chatbot import generate_chat_response, get_llm_config
from database import (
    SUBJECT_COLUMNS,
    compute_grade,
    compute_risk_level,
    get_connection,
    get_settings_dict,
    init_db,
    log_activity,
    utc_now,
)
from ml_engine import (
    FEATURE_COLUMNS,
    get_model_status,
    predict_all_students,
    predict_from_features,
    train_models,
)
from recommendations import build_student_recommendation

app = FastAPI(title="EduPulse AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    get_model_status()


class StudentPayload(BaseModel):
    student_code: Optional[str] = None
    name: str = Field(..., min_length=2, max_length=120)
    email: Optional[str] = ""
    department: str = Field(..., min_length=2, max_length=80)
    semester: int = Field(1, ge=1, le=12)
    attendance: float = Field(..., ge=0, le=100)
    study_hours: float = Field(..., ge=0, le=80)
    assignments_completed: float = Field(..., ge=0, le=100)
    previous_score: float = Field(..., ge=0, le=100)
    lms_logins: int = Field(5, ge=0, le=100)
    math_score: float = Field(..., ge=0, le=100)
    science_score: float = Field(..., ge=0, le=100)
    english_score: float = Field(..., ge=0, le=100)
    cs_score: float = Field(..., ge=0, le=100)
    history_score: float = Field(..., ge=0, le=100)


class PredictPayload(BaseModel):
    attendance: Optional[float] = Field(None, ge=0, le=100)
    study_hours: Optional[float] = Field(None, ge=0, le=80)
    assignments_completed: Optional[float] = Field(None, ge=0, le=100)
    previous_score: Optional[float] = Field(None, ge=0, le=100)
    lms_logins: Optional[int] = Field(None, ge=0, le=100)


class ChatPayload(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class SettingsPayload(BaseModel):
    institution_name: Optional[str] = None
    at_risk_marks_threshold: Optional[float] = Field(None, ge=20, le=90)
    at_risk_attendance_threshold: Optional[float] = Field(None, ge=30, le=95)
    academic_term: Optional[str] = None
    gemini_api_key: Optional[str] = None
    openai_api_key: Optional[str] = None


def _recalculate_all_students(conn) -> None:
    settings = get_settings_dict(conn)
    m_thresh = float(settings["at_risk_marks_threshold"])
    a_thresh = float(settings["at_risk_attendance_threshold"])
    rows = conn.execute("SELECT * FROM students").fetchall()
    for r in rows:
        avg = round(
            (r["math_score"] + r["science_score"] + r["english_score"] + r["cs_score"] + r["history_score"]) / 5.0,
            2,
        )
        grade = compute_grade(avg)
        risk = compute_risk_level(avg, r["attendance"], m_thresh, a_thresh)
        conn.execute(
            "UPDATE students SET average_marks = ?, grade = ?, risk_level = ? WHERE id = ?",
            (avg, grade, risk, r["id"]),
        )


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    conn = get_connection()
    try:
        count = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        llm_cfg = get_llm_config(conn)
    finally:
        conn.close()
    return {"status": "ok", "students": count, "llm_configured": llm_cfg["configured"], "chat_provider": llm_cfg["provider"]}


@app.get("/api/dashboard")
def get_dashboard() -> dict[str, Any]:
    conn = get_connection()
    try:
        students = [dict(r) for r in conn.execute("SELECT * FROM students ORDER BY id DESC").fetchall()]
        activities = [dict(r) for r in conn.execute("SELECT * FROM activities ORDER BY id DESC LIMIT 10").fetchall()]
        trends = [dict(r) for r in conn.execute("SELECT * FROM historical_trends ORDER BY id ASC").fetchall()]
        settings = get_settings_dict(conn)
    finally:
        conn.close()

    total = len(students)
    if total == 0:
        return {
            "kpis": {
                "total_students": 0,
                "average_marks": 0,
                "average_attendance": 0,
                "at_risk_students": 0,
                "medium_risk_students": 0,
                "pass_rate": 0,
            },
            "subject_comparison": [],
            "grade_distribution": [],
            "risk_distribution": [],
            "performance_bands": [],
            "trends": trends,
            "at_risk_watchlist": [],
            "recent_activities": activities,
            "settings": settings,
        }

    avg_marks = round(sum(s["average_marks"] for s in students) / total, 1)
    avg_attendance = round(sum(s["attendance"] for s in students) / total, 1)
    high_risk = [s for s in students if s["risk_level"] == "High"]
    med_risk = [s for s in students if s["risk_level"] == "Medium"]
    low_risk = [s for s in students if s["risk_level"] == "Low"]
    pass_rate = round(sum(1 for s in students if s["average_marks"] >= float(settings["at_risk_marks_threshold"])) / total * 100, 1)

    subject_comparison = []
    for col, label in SUBJECT_COLUMNS:
        vals = [s[col] for s in students]
        subject_comparison.append(
            {
                "subject": label,
                "average": round(sum(vals) / total, 1),
                "highest": round(max(vals), 1),
                "lowest": round(min(vals), 1),
            }
        )

    grade_order = ["A+", "A", "B", "C", "D", "F"]
    grade_counts = {g: 0 for g in grade_order}
    for s in students:
        grade_counts[s["grade"]] = grade_counts.get(s["grade"], 0) + 1
    grade_distribution = [{"grade": g, "count": grade_counts[g]} for g in grade_order]

    risk_distribution = [
        {"name": "Low Risk", "value": len(low_risk), "color": "#10B981"},
        {"name": "Medium Risk", "value": len(med_risk), "color": "#F59E0B"},
        {"name": "High Risk", "value": len(high_risk), "color": "#EF4444"},
    ]

    bands = [
        ("90-100", 90, 101),
        ("80-89", 80, 90),
        ("70-79", 70, 80),
        ("60-69", 60, 70),
        ("< 60", 0, 60),
    ]
    performance_bands = [
        {"band": label, "students": sum(1 for s in students if lo <= s["average_marks"] < hi)}
        for label, lo, hi in bands
    ]

    # Append live current term snapshot to trends for comparison
    live_trends = list(trends) + [
        {
            "term": f"{settings['academic_term']} (Current)",
            "avg_marks": avg_marks,
            "avg_attendance": avg_attendance,
            "pass_rate": pass_rate,
            "at_risk_count": len(high_risk),
            "student_count": total,
        }
    ]

    ml_meta = get_model_status()
    ml_preds = predict_all_students(students)
    pred_by_id = {p["id"]: p for p in ml_preds}
    ml_high_risk = [p for p in ml_preds if p["predicted_risk_level"] == "High"]
    avg_pred_score = round(sum(p["predicted_score"] for p in ml_preds) / total, 1) if ml_preds else 0

    watchlist = []
    for s in sorted(high_risk, key=lambda x: x["average_marks"])[:6]:
        p = pred_by_id.get(s["id"], {})
        watchlist.append(
            {
                **s,
                "predicted_score": p.get("predicted_score"),
                "risk_probability": p.get("risk_probability"),
                "predicted_risk_level": p.get("predicted_risk_level"),
            }
        )

    top_imp = ml_meta["feature_importances"][0] if ml_meta.get("feature_importances") else None
    ml_summary = {
        "dataset_mode": ml_meta["dataset_mode"],
        "is_demo_dataset": ml_meta["is_demo_dataset"],
        "evaluation_available": ml_meta.get("evaluation_available", True),
        "evaluation_warning": ml_meta.get("evaluation_warning"),
        "accuracy": ml_meta["metrics"]["accuracy"],
        "r2_score": ml_meta["metrics"]["r2_score"],
        "ml_at_risk_count": len(ml_high_risk),
        "avg_predicted_score": avg_pred_score,
        "top_factor": top_imp["label"] if top_imp else "Attendance Rate (%)",
        "top_factor_pct": top_imp["importance"] if top_imp else 0,
    }

    return {
        "kpis": {
            "total_students": total,
            "average_marks": avg_marks,
            "average_attendance": avg_attendance,
            "at_risk_students": len(high_risk),
            "medium_risk_students": len(med_risk),
            "pass_rate": pass_rate,
        },
        "ml_summary": ml_summary,
        "subject_comparison": subject_comparison,
        "grade_distribution": grade_distribution,
        "risk_distribution": risk_distribution,
        "performance_bands": performance_bands,
        "trends": live_trends,
        "at_risk_watchlist": watchlist,
        "recent_activities": activities,
        "settings": settings,
    }


@app.get("/api/students")
def list_students(
    search: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
) -> list[dict[str, Any]]:
    conn = get_connection()
    try:
        query = "SELECT * FROM students WHERE 1=1"
        params: list[Any] = []
        if search:
            like = f"%{search.strip()}%"
            query += " AND (name LIKE ? OR student_code LIKE ? OR email LIKE ? OR department LIKE ?)"
            params.extend([like, like, like, like])
        if department and department != "All":
            query += " AND department = ?"
            params.append(department)
        if risk_level and risk_level != "All":
            query += " AND risk_level = ?"
            params.append(risk_level)
        query += " ORDER BY id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.get("/api/students/{student_id}")
def get_student_profile(student_id: int) -> dict[str, Any]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        student = dict(row)
        settings = get_settings_dict(conn)
    finally:
        conn.close()

    ml_pred = predict_from_features({col: student[col] for col in FEATURE_COLUMNS})
    rec = build_student_recommendation(
        student,
        float(settings["at_risk_marks_threshold"]),
        float(settings["at_risk_attendance_threshold"]),
    )
    return {"student": student, "ml_prediction": ml_pred, "recommendations": rec}


@app.post("/api/students", status_code=201)
def create_student(payload: StudentPayload) -> dict[str, Any]:
    conn = get_connection()
    try:
        settings = get_settings_dict(conn)
        m_thresh = float(settings["at_risk_marks_threshold"])
        a_thresh = float(settings["at_risk_attendance_threshold"])

        code = (payload.student_code or "").strip().upper()
        if not code:
            max_id = conn.execute("SELECT COALESCE(MAX(id), 0) FROM students").fetchone()[0]
            code = f"STU-{1001 + max_id}"
            while conn.execute("SELECT 1 FROM students WHERE student_code = ?", (code,)).fetchone():
                max_id += 1
                code = f"STU-{1001 + max_id}"
        else:
            if conn.execute("SELECT 1 FROM students WHERE student_code = ?", (code,)).fetchone():
                raise HTTPException(status_code=400, detail=f"Student code {code} already exists.")

        avg = round(
            (payload.math_score + payload.science_score + payload.english_score + payload.cs_score + payload.history_score) / 5.0,
            2,
        )
        grade = compute_grade(avg)
        risk = compute_risk_level(avg, payload.attendance, m_thresh, a_thresh)
        now = utc_now()

        cur = conn.execute(
            """
            INSERT INTO students (
                student_code, name, email, department, semester, attendance,
                study_hours, assignments_completed, previous_score, lms_logins,
                math_score, science_score, english_score, cs_score, history_score,
                average_marks, grade, risk_level, source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?)
            """,
            (
                code,
                payload.name.strip(),
                (payload.email or "").strip(),
                payload.department.strip(),
                payload.semester,
                payload.attendance,
                payload.study_hours,
                payload.assignments_completed,
                payload.previous_score,
                payload.lms_logins,
                payload.math_score,
                payload.science_score,
                payload.english_score,
                payload.cs_score,
                payload.history_score,
                avg,
                grade,
                risk,
                now,
                now,
            ),
        )
        new_id = cur.lastrowid
        log_activity(conn, "Student Added", f"Added {payload.name.strip()} ({code}) — {avg:.1f}% avg ({risk} Risk).", "student")
        conn.commit()
        row = conn.execute("SELECT * FROM students WHERE id = ?", (new_id,)).fetchone()
        return dict(row)
    finally:
        conn.close()


@app.put("/api/students/{student_id}")
def update_student(student_id: int, payload: StudentPayload) -> dict[str, Any]:
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Student not found")

        settings = get_settings_dict(conn)
        m_thresh = float(settings["at_risk_marks_threshold"])
        a_thresh = float(settings["at_risk_attendance_threshold"])

        code = (payload.student_code or existing["student_code"]).strip().upper()
        clash = conn.execute("SELECT id FROM students WHERE student_code = ? AND id != ?", (code, student_id)).fetchone()
        if clash:
            raise HTTPException(status_code=400, detail=f"Student code {code} belongs to another student.")

        avg = round(
            (payload.math_score + payload.science_score + payload.english_score + payload.cs_score + payload.history_score) / 5.0,
            2,
        )
        grade = compute_grade(avg)
        risk = compute_risk_level(avg, payload.attendance, m_thresh, a_thresh)
        now = utc_now()

        conn.execute(
            """
            UPDATE students SET
                student_code = ?, name = ?, email = ?, department = ?, semester = ?,
                attendance = ?, study_hours = ?, assignments_completed = ?, previous_score = ?, lms_logins = ?,
                math_score = ?, science_score = ?, english_score = ?, cs_score = ?, history_score = ?,
                average_marks = ?, grade = ?, risk_level = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                code,
                payload.name.strip(),
                (payload.email or "").strip(),
                payload.department.strip(),
                payload.semester,
                payload.attendance,
                payload.study_hours,
                payload.assignments_completed,
                payload.previous_score,
                payload.lms_logins,
                payload.math_score,
                payload.science_score,
                payload.english_score,
                payload.cs_score,
                payload.history_score,
                avg,
                grade,
                risk,
                now,
                student_id,
            ),
        )
        log_activity(conn, "Student Updated", f"Updated {payload.name.strip()} ({code}) — {avg:.1f}% avg ({risk} Risk).", "student")
        conn.commit()
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        return dict(row)
    finally:
        conn.close()


@app.delete("/api/students/{student_id}")
def delete_student(student_id: int) -> dict[str, str]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
        log_activity(conn, "Student Removed", f"Deleted {row['name']} ({row['student_code']}).", "student")
        conn.commit()
        return {"status": "deleted", "student_code": row["student_code"]}
    finally:
        conn.close()


@app.get("/api/upload/template")
def download_upload_template(target: str = Query("students")) -> StreamingResponse:
    if target == "historical":
        df = pd.DataFrame(
            [
                {"cohort_term": "Fall 2025", "attendance": 88, "study_hours": 14, "assignments_completed": 90, "previous_score": 78, "lms_logins": 9, "final_score": 83},
                {"cohort_term": "Fall 2025", "attendance": 62, "study_hours": 5, "assignments_completed": 55, "previous_score": 58, "lms_logins": 3, "final_score": 52},
            ]
        )
        fname = "edupulse_historical_template.csv"
    else:
        df = pd.DataFrame(
            [
                {
                    "student_code": "STU-2001",
                    "name": "Jordan Patel",
                    "email": "jordan.patel@edupulse.edu",
                    "department": "Computer Science",
                    "semester": 3,
                    "attendance": 84,
                    "study_hours": 13,
                    "assignments_completed": 88,
                    "previous_score": 77,
                    "lms_logins": 8,
                    "math_score": 81,
                    "science_score": 78,
                    "english_score": 82,
                    "cs_score": 89,
                    "history_score": 74,
                },
                {
                    "student_code": "STU-2002",
                    "name": "Clara Chen",
                    "email": "clara.chen@edupulse.edu",
                    "department": "Data Science",
                    "semester": 2,
                    "attendance": 65,
                    "study_hours": 6,
                    "assignments_completed": 60,
                    "previous_score": 61,
                    "lms_logins": 3,
                    "math_score": 54,
                    "science_score": 59,
                    "english_score": 66,
                    "cs_score": 57,
                    "history_score": 58,
                },
            ]
        )
        fname = "edupulse_students_template.csv"

    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={fname}"},
    )


@app.post("/api/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    target_type: str = Form("students"),
    replace_demo: bool = Form(False),
) -> dict[str, Any]:
    filename = file.filename or "upload.csv"
    lower_name = filename.lower()
    if not (lower_name.endswith(".csv") or lower_name.endswith(".xlsx") or lower_name.endswith(".xls")):
        raise HTTPException(status_code=400, detail="Unsupported file format. Please upload a .csv or .xlsx file.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        if lower_name.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {exc}")

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded dataset contains 0 rows.")

    # Normalize column names
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    total_rows = len(df)
    errors: list[str] = []
    imputed_cells = 0

    conn = get_connection()
    try:
        settings = get_settings_dict(conn)
        m_thresh = float(settings["at_risk_marks_threshold"])
        a_thresh = float(settings["at_risk_attendance_threshold"])

        if target_type == "historical":
            required = ["attendance", "study_hours", "assignments_completed", "previous_score", "final_score"]
            missing_cols = [c for c in required if c not in df.columns]
            if missing_cols:
                raise HTTPException(
                    status_code=400,
                    detail=f"Missing required columns for historical ML upload: {', '.join(missing_cols)}",
                )

            if "cohort_term" not in df.columns:
                df["cohort_term"] = "Uploaded Cohort"
            if "lms_logins" not in df.columns:
                df["lms_logins"] = 6

            numeric_cols = ["attendance", "study_hours", "assignments_completed", "previous_score", "lms_logins", "final_score"]
            for col in numeric_cols:
                df[col] = pd.to_numeric(df[col], errors="coerce")

            # Drop rows missing the target final_score
            rejected_mask = df["final_score"].isna() | (df["final_score"] < 0) | (df["final_score"] > 100)
            rejected_rows = int(rejected_mask.sum())
            if rejected_rows > 0:
                errors.append(f"{rejected_rows} row(s) rejected due to missing or out-of-range final_score (0-100).")
            valid_df = df[~rejected_mask].copy()

            if valid_df.empty:
                raise HTTPException(status_code=400, detail="No valid historical rows remained after validation.")

            # Median imputation for missing feature cells
            for col in ["attendance", "study_hours", "assignments_completed", "previous_score", "lms_logins"]:
                na_count = int(valid_df[col].isna().sum())
                if na_count > 0:
                    imputed_cells += na_count
                    med = valid_df[col].median() if valid_df[col].notna().any() else np.nan
                    fill_val = float(med) if not pd.isna(med) else 70.0
                    valid_df[col] = valid_df[col].fillna(fill_val)

            if replace_demo:
                conn.execute("DELETE FROM historical_records WHERE is_synthetic_demo = 1")

            rows_to_insert = []
            for _, row in valid_df.iterrows():
                att = float(np.clip(row["attendance"], 0, 100))
                hrs = float(np.clip(row["study_hours"], 0, 80))
                assign = float(np.clip(row["assignments_completed"], 0, 100))
                prev = float(np.clip(row["previous_score"], 0, 100))
                lms = int(np.clip(round(row["lms_logins"]), 0, 100))
                f_score = float(np.clip(row["final_score"], 0, 100))
                at_risk = 1 if (f_score < m_thresh or att < a_thresh) else 0
                rows_to_insert.append((str(row["cohort_term"]), att, hrs, assign, prev, lms, f_score, at_risk, 0))

            conn.executemany(
                """
                INSERT INTO historical_records (
                    cohort_term, attendance, study_hours, assignments_completed,
                    previous_score, lms_logins, final_score, at_risk, is_synthetic_demo
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                rows_to_insert,
            )
            valid_rows = len(rows_to_insert)
            conn.execute(
                """
                INSERT INTO upload_batches (filename, target_type, total_rows, valid_rows, imputed_cells, rejected_rows, created_at)
                VALUES (?, 'historical', ?, ?, ?, ?, ?)
                """,
                (filename, total_rows, valid_rows, imputed_cells, rejected_rows, utc_now()),
            )
            log_activity(conn, "Historical Cohort Uploaded", f"Imported {valid_rows} labeled records from {filename} ({imputed_cells} missing cells imputed).", "upload")
            conn.commit()
            ml_meta = train_models()
            preview = valid_df.head(20).round(2).to_dict(orient="records")
            return {
                "filename": filename,
                "target_type": "historical",
                "summary": {
                    "total_rows": total_rows,
                    "valid_rows": valid_rows,
                    "imputed_cells": imputed_cells,
                    "rejected_rows": rejected_rows,
                    "errors": errors,
                    "retrained_model_mode": ml_meta["dataset_mode"],
                },
                "preview": preview,
            }

        # Default: student roster upload
        required = ["name", "math_score", "science_score", "english_score", "cs_score", "history_score"]
        missing_cols = [c for c in required if c not in df.columns]
        if missing_cols:
            raise HTTPException(
                status_code=400,
                detail=f"Missing required student columns: {', '.join(missing_cols)}",
            )

        if "department" not in df.columns:
            df["department"] = "General Studies"
        if "email" not in df.columns:
            df["email"] = ""
        if "semester" not in df.columns:
            df["semester"] = 1
        if "attendance" not in df.columns:
            df["attendance"] = np.nan
        if "study_hours" not in df.columns:
            df["study_hours"] = np.nan
        if "assignments_completed" not in df.columns:
            df["assignments_completed"] = np.nan
        if "previous_score" not in df.columns:
            df["previous_score"] = np.nan
        if "lms_logins" not in df.columns:
            df["lms_logins"] = np.nan

        numeric_cols = [
            "semester", "attendance", "study_hours", "assignments_completed",
            "previous_score", "lms_logins", "math_score", "science_score",
            "english_score", "cs_score", "history_score",
        ]
        for col in numeric_cols:
            df[col] = pd.to_numeric(df[col], errors="coerce")

        # Reject rows with blank name or impossible scores (<0 or >100)
        df["name"] = df["name"].astype(str).str.strip()
        bad_name = df["name"].isin(["", "nan", "None"])
        bad_scores = pd.Series(False, index=df.index)
        for scol in ["math_score", "science_score", "english_score", "cs_score", "history_score", "attendance"]:
            col_vals = df[scol]
            bad_scores = bad_scores | (col_vals.notna() & ((col_vals < 0) | (col_vals > 100)))

        rejected_mask = bad_name | bad_scores
        rejected_rows = int(rejected_mask.sum())
        if rejected_rows > 0:
            errors.append(f"{rejected_rows} row(s) rejected due to blank name or scores outside 0-100.")

        valid_df = df[~rejected_mask].copy()
        if valid_df.empty:
            raise HTTPException(status_code=400, detail="No valid student rows remained after validation.")

        defaults = {
            "semester": 1,
            "attendance": 80.0,
            "study_hours": 10.0,
            "assignments_completed": 78.0,
            "previous_score": 72.0,
            "lms_logins": 6,
            "math_score": 70.0,
            "science_score": 70.0,
            "english_score": 70.0,
            "cs_score": 70.0,
            "history_score": 70.0,
        }
        for col, fallback in defaults.items():
            na_count = int(valid_df[col].isna().sum())
            if na_count > 0:
                imputed_cells += na_count
                med = valid_df[col].median() if valid_df[col].notna().any() else np.nan
                fill_val = float(med) if not pd.isna(med) else fallback
                valid_df[col] = valid_df[col].fillna(fill_val)

        valid_df["department"] = (
            valid_df["department"]
            .replace(["", "nan", "None", "null"], np.nan)
            .fillna("General Studies")
            .astype(str)
            .str.strip()
        )
        valid_df["email"] = (
            valid_df["email"]
            .replace(["nan", "None", "null"], "")
            .fillna("")
            .astype(str)
            .str.strip()
        )

        # Deduplicate duplicate student_code entries within the same file
        if "student_code" in valid_df.columns:
            has_code = valid_df["student_code"].notna() & ~valid_df["student_code"].astype(str).str.strip().str.upper().isin(["", "NAN", "NONE"])
            if has_code.any():
                valid_df.loc[has_code, "student_code"] = valid_df.loc[has_code, "student_code"].astype(str).str.strip().str.upper()
                before_dedup = len(valid_df)
                coded = valid_df[has_code].drop_duplicates(subset=["student_code"], keep="last")
                uncoded = valid_df[~has_code]
                valid_df = pd.concat([coded, uncoded], ignore_index=True)
                dup_removed = before_dedup - len(valid_df)
                if dup_removed > 0:
                    errors.append(f"{dup_removed} duplicate student_code row(s) deduplicated (kept latest).")

        if replace_demo:
            conn.execute("DELETE FROM students WHERE source = 'sample'")

        max_id = conn.execute("SELECT COALESCE(MAX(id), 0) FROM students").fetchone()[0]
        now = utc_now()
        inserted_preview = []

        for idx, row in valid_df.iterrows():
            raw_code = str(row.get("student_code", "")).strip().upper()
            if not raw_code or raw_code in ("NAN", "NONE"):
                max_id += 1
                code = f"STU-{1001 + max_id}"
            else:
                code = raw_code

            m = float(np.clip(row["math_score"], 0, 100))
            s = float(np.clip(row["science_score"], 0, 100))
            e = float(np.clip(row["english_score"], 0, 100))
            cs = float(np.clip(row["cs_score"], 0, 100))
            h = float(np.clip(row["history_score"], 0, 100))
            att = float(np.clip(row["attendance"], 0, 100))
            avg = round((m + s + e + cs + h) / 5.0, 2)
            grade = compute_grade(avg)
            risk = compute_risk_level(avg, att, m_thresh, a_thresh)

            conn.execute(
                """
                INSERT INTO students (
                    student_code, name, email, department, semester, attendance,
                    study_hours, assignments_completed, previous_score, lms_logins,
                    math_score, science_score, english_score, cs_score, history_score,
                    average_marks, grade, risk_level, source, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'upload', ?, ?)
                ON CONFLICT(student_code) DO UPDATE SET
                    name=excluded.name, email=excluded.email, department=excluded.department,
                    semester=excluded.semester, attendance=excluded.attendance, study_hours=excluded.study_hours,
                    assignments_completed=excluded.assignments_completed, previous_score=excluded.previous_score,
                    lms_logins=excluded.lms_logins, math_score=excluded.math_score, science_score=excluded.science_score,
                    english_score=excluded.english_score, cs_score=excluded.cs_score, history_score=excluded.history_score,
                    average_marks=excluded.average_marks, grade=excluded.grade, risk_level=excluded.risk_level,
                    source='upload', updated_at=excluded.updated_at
                """,
                (
                    code,
                    row["name"],
                    row["email"],
                    row["department"] or "General Studies",
                    int(np.clip(round(row["semester"]), 1, 12)),
                    round(att, 1),
                    round(float(np.clip(row["study_hours"], 0, 80)), 1),
                    round(float(np.clip(row["assignments_completed"], 0, 100)), 1),
                    round(float(np.clip(row["previous_score"], 0, 100)), 1),
                    int(np.clip(round(row["lms_logins"]), 0, 100)),
                    round(m, 1),
                    round(s, 1),
                    round(e, 1),
                    round(cs, 1),
                    round(h, 1),
                    avg,
                    grade,
                    risk,
                    now,
                    now,
                ),
            )
            if len(inserted_preview) < 25:
                inserted_preview.append(
                    {
                        "student_code": code,
                        "name": row["name"],
                        "department": row["department"],
                        "attendance": round(att, 1),
                        "average_marks": avg,
                        "grade": grade,
                        "risk_level": risk,
                    }
                )

        valid_rows = len(valid_df)
        conn.execute(
            """
            INSERT INTO upload_batches (filename, target_type, total_rows, valid_rows, imputed_cells, rejected_rows, created_at)
            VALUES (?, 'students', ?, ?, ?, ?, ?)
            """,
            (filename, total_rows, valid_rows, imputed_cells, rejected_rows, utc_now()),
        )
        log_activity(conn, "Dataset Uploaded", f"Imported {valid_rows} student records from {filename} ({imputed_cells} missing cells median-imputed).", "upload")
        conn.commit()
        return {
            "filename": filename,
            "target_type": "students",
            "summary": {
                "total_rows": total_rows,
                "valid_rows": valid_rows,
                "imputed_cells": imputed_cells,
                "rejected_rows": rejected_rows,
                "errors": errors,
            },
            "preview": inserted_preview,
        }
    finally:
        conn.close()


@app.get("/api/upload/history")
def get_upload_history() -> list[dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM upload_batches ORDER BY id DESC LIMIT 10").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.get("/api/analytics")
def get_analytics() -> dict[str, Any]:
    conn = get_connection()
    try:
        students = [dict(r) for r in conn.execute("SELECT * FROM students ORDER BY average_marks DESC").fetchall()]
        trends = [dict(r) for r in conn.execute("SELECT * FROM historical_trends ORDER BY id ASC").fetchall()]
        settings = get_settings_dict(conn)
    finally:
        conn.close()

    total = len(students)
    if total == 0:
        return {
            "subject_performance": [],
            "department_comparison": [],
            "attendance_scatter": [],
            "grade_distribution": [],
            "historical_trends": trends,
            "students": [],
        }

    subject_performance = []
    for col, label in SUBJECT_COLUMNS:
        vals = [s[col] for s in students]
        pass_cnt = sum(1 for v in vals if v >= float(settings["at_risk_marks_threshold"]))
        subject_performance.append(
            {
                "subject": label,
                "average": round(sum(vals) / total, 1),
                "min": round(min(vals), 1),
                "max": round(max(vals), 1),
                "pass_rate": round(pass_cnt / total * 100, 1),
            }
        )

    dept_map: dict[str, list[dict[str, Any]]] = {}
    for s in students:
        dept_map.setdefault(s["department"], []).append(s)

    department_comparison = []
    for dept, items in dept_map.items():
        n = len(items)
        department_comparison.append(
            {
                "department": dept,
                "students": n,
                "avg_marks": round(sum(i["average_marks"] for i in items) / n, 1),
                "avg_attendance": round(sum(i["attendance"] for i in items) / n, 1),
                "at_risk": sum(1 for i in items if i["risk_level"] == "High"),
            }
        )

    attendance_scatter = [
        {
            "name": s["name"],
            "student_code": s["student_code"],
            "attendance": s["attendance"],
            "average_marks": s["average_marks"],
            "study_hours": s["study_hours"],
            "risk_level": s["risk_level"],
        }
        for s in students
    ]

    grade_order = ["A+", "A", "B", "C", "D", "F"]
    grade_distribution = [
        {"grade": g, "count": sum(1 for s in students if s["grade"] == g)}
        for g in grade_order
    ]

    att_vals = [float(s["attendance"]) for s in students]
    att_thresh = float(settings["at_risk_attendance_threshold"])
    attendance_stats = {
        "average": round(sum(att_vals) / total, 1),
        "min": round(min(att_vals), 1),
        "max": round(max(att_vals), 1),
        "below_threshold_count": sum(1 for a in att_vals if a < att_thresh),
        "above_90_count": sum(1 for a in att_vals if a >= 90.0),
        "threshold": att_thresh,
    }

    avg_m = round(sum(s["average_marks"] for s in students) / total, 1)
    avg_a = attendance_stats["average"]
    pass_rate = round(sum(1 for s in students if s["average_marks"] >= float(settings["at_risk_marks_threshold"])) / total * 100, 1)
    at_risk_cnt = sum(1 for s in students if s["risk_level"] == "High")
    live_trends = list(trends) + [
        {
            "term": f"{settings['academic_term']} (Live)",
            "avg_marks": avg_m,
            "avg_attendance": avg_a,
            "pass_rate": pass_rate,
            "at_risk_count": at_risk_cnt,
            "student_count": total,
        }
    ]

    return {
        "subject_performance": subject_performance,
        "department_comparison": department_comparison,
        "attendance_stats": attendance_stats,
        "attendance_scatter": attendance_scatter,
        "grade_distribution": grade_distribution,
        "historical_trends": live_trends,
        "students": students,
    }


@app.get("/api/ml/status")
def ml_status() -> dict[str, Any]:
    conn = get_connection()
    try:
        students = [dict(r) for r in conn.execute("SELECT * FROM students").fetchall()]
    finally:
        conn.close()
    metadata = get_model_status()
    predictions = predict_all_students(students)
    return {"model": metadata, "student_predictions": predictions}


@app.post("/api/ml/train")
def ml_train() -> dict[str, Any]:
    metadata = train_models()
    conn = get_connection()
    try:
        log_activity(
            conn,
            "ML Model Trained",
            f"Trained on {metadata['total_records']} records ({metadata['dataset_mode']}). Test Accuracy: {metadata['metrics']['accuracy']}%, R²: {metadata['metrics']['r2_score']}.",
            "ml",
        )
        students = [dict(r) for r in conn.execute("SELECT * FROM students").fetchall()]
        conn.commit()
    finally:
        conn.close()
    predictions = predict_all_students(students)
    return {"model": metadata, "student_predictions": predictions}


@app.post("/api/ml/predict")
def ml_predict_custom(payload: PredictPayload) -> dict[str, Any]:
    return predict_from_features(payload.model_dump())


@app.get("/api/recommendations")
def get_all_recommendations(student_id: Optional[int] = Query(None)) -> dict[str, Any]:
    conn = get_connection()
    try:
        settings = get_settings_dict(conn)
        m_thresh = float(settings["at_risk_marks_threshold"])
        a_thresh = float(settings["at_risk_attendance_threshold"])
        if student_id is not None:
            row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Student not found")
            return {"plans": [build_student_recommendation(dict(row), m_thresh, a_thresh)]}

        rows = conn.execute("SELECT * FROM students ORDER BY average_marks ASC").fetchall()
        plans = [build_student_recommendation(dict(r), m_thresh, a_thresh) for r in rows]
        return {"plans": plans}
    finally:
        conn.close()


@app.post("/api/chat")
async def chat_endpoint(payload: ChatPayload) -> dict[str, Any]:
    msg = payload.message.strip()
    if not msg:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    return await generate_chat_response(msg)


@app.get("/api/reports/faculty")
def download_faculty_report(format: str = Query("csv")) -> Any:
    conn = get_connection()
    try:
        students = [dict(r) for r in conn.execute("SELECT * FROM students ORDER BY average_marks DESC").fetchall()]
        settings = get_settings_dict(conn)
        log_activity(conn, "Faculty Report Exported", f"Downloaded faculty cohort report ({format.upper()}) for {len(students)} students.", "report")
        conn.commit()
    finally:
        conn.close()

    if format == "json":
        total = len(students)
        return {
            "institution": settings["institution_name"],
            "term": settings["academic_term"],
            "generated_at": utc_now(),
            "total_students": total,
            "average_marks": round(sum(s["average_marks"] for s in students) / total, 2) if total else 0,
            "average_attendance": round(sum(s["attendance"] for s in students) / total, 2) if total else 0,
            "at_risk_count": sum(1 for s in students if s["risk_level"] == "High"),
            "students": students,
        }

    df = pd.DataFrame(students)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=edupulse_faculty_report.csv"},
    )


@app.get("/api/reports/student/{student_id}")
def download_student_report(student_id: int, format: str = Query("csv")) -> Any:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        student = dict(row)
        settings = get_settings_dict(conn)
        log_activity(conn, "Student Report Exported", f"Downloaded report for {student['name']} ({student['student_code']}).", "report")
        conn.commit()
    finally:
        conn.close()

    rec = build_student_recommendation(
        student,
        float(settings["at_risk_marks_threshold"]),
        float(settings["at_risk_attendance_threshold"]),
    )
    pred = predict_from_features({col: student[col] for col in FEATURE_COLUMNS})

    if format == "json":
        return {
            "institution": settings["institution_name"],
            "term": settings["academic_term"],
            "generated_at": utc_now(),
            "student": student,
            "ml_prediction": pred,
            "recommendations": rec,
        }

    rows = [
        {"section": "Profile", "item": "Student Code", "value": student["student_code"]},
        {"section": "Profile", "item": "Name", "value": student["name"]},
        {"section": "Profile", "item": "Department", "value": student["department"]},
        {"section": "Metrics", "item": "Average Marks (%)", "value": student["average_marks"]},
        {"section": "Metrics", "item": "Grade", "value": student["grade"]},
        {"section": "Metrics", "item": "Attendance (%)", "value": student["attendance"]},
        {"section": "Metrics", "item": "Risk Level", "value": student["risk_level"]},
        {"section": "ML Prediction", "item": f"Predicted Score ({pred['dataset_mode']})", "value": pred["predicted_score"]},
        {"section": "ML Prediction", "item": "ML Risk Probability (%)", "value": pred["risk_probability"]},
    ]
    for w in rec["weak_subjects"]:
        rows.append({"section": "Focus Subject", "item": w["subject"], "value": f"{w['current_score']}% -> Target {w['target_score']}%"})
    for day in rec["weekly_study_plan"]:
        rows.append({"section": "Weekly Plan", "item": f"{day['day']} ({day['duration']})", "value": f"{day['focus']}: {day['task']}"})

    df = pd.DataFrame(rows)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={student['student_code']}_report.csv"},
    )


@app.get("/api/settings")
def get_settings() -> dict[str, Any]:
    conn = get_connection()
    try:
        settings = get_settings_dict(conn)
        llm_cfg = get_llm_config(conn)
    finally:
        conn.close()
    safe_settings = {
        "institution_name": settings.get("institution_name", "EduPulse University"),
        "at_risk_marks_threshold": float(settings.get("at_risk_marks_threshold", 60)),
        "at_risk_attendance_threshold": float(settings.get("at_risk_attendance_threshold", 75)),
        "academic_term": settings.get("academic_term", "Fall 2026"),
        "llm_configured": llm_cfg["configured"],
        "chat_provider": llm_cfg["provider"],
        "has_gemini_key": bool(settings.get("gemini_api_key")),
        "has_openai_key": bool(settings.get("openai_api_key")),
    }
    return safe_settings


@app.put("/api/settings")
def update_settings(payload: SettingsPayload) -> dict[str, Any]:
    conn = get_connection()
    try:
        updates = {}
        if payload.institution_name is not None:
            updates["institution_name"] = payload.institution_name.strip() or "EduPulse University"
        if payload.at_risk_marks_threshold is not None:
            updates["at_risk_marks_threshold"] = str(payload.at_risk_marks_threshold)
        if payload.at_risk_attendance_threshold is not None:
            updates["at_risk_attendance_threshold"] = str(payload.at_risk_attendance_threshold)
        if payload.academic_term is not None:
            updates["academic_term"] = payload.academic_term.strip() or "Fall 2026"
        if payload.gemini_api_key is not None:
            updates["gemini_api_key"] = payload.gemini_api_key.strip()
        if payload.openai_api_key is not None:
            updates["openai_api_key"] = payload.openai_api_key.strip()

        for k, v in updates.items():
            conn.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (k, v))

        _recalculate_all_students(conn)
        log_activity(conn, "Settings Updated", "Updated platform configuration and recalculated student risk statuses.", "system")
        conn.commit()
    finally:
        conn.close()
    return get_settings()


@app.post("/api/settings/reset-demo")
def reset_demo_data() -> dict[str, str]:
    init_db(force_reseed=True)
    train_models()
    return {"status": "reset", "message": "Demo SQLite data and ML models restored."}
