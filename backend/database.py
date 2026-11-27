import sqlite3
from pathlib import Path
from datetime import datetime, timezone
import numpy as np

DB_PATH = Path(__file__).parent / "edupulse.db"

SUBJECT_COLUMNS = [
    ("math_score", "Mathematics"),
    ("science_score", "Science"),
    ("english_score", "English"),
    ("cs_score", "Computer Science"),
    ("history_score", "History & Social"),
]

DEFAULT_SETTINGS = {
    "institution_name": "EduPulse University",
    "at_risk_marks_threshold": "60",
    "at_risk_attendance_threshold": "75",
    "academic_term": "Fall 2026",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def compute_grade(avg: float) -> str:
    if avg >= 90:
        return "A+"
    if avg >= 80:
        return "A"
    if avg >= 70:
        return "B"
    if avg >= 60:
        return "C"
    if avg >= 50:
        return "D"
    return "F"


def compute_risk_level(avg: float, attendance: float, marks_thresh: float = 60.0, att_thresh: float = 75.0) -> str:
    if avg < marks_thresh or attendance < att_thresh:
        return "High"
    if avg < marks_thresh + 10 or attendance < att_thresh + 7:
        return "Medium"
    return "Low"


def get_settings_dict(conn: sqlite3.Connection) -> dict[str, str]:
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    result = dict(DEFAULT_SETTINGS)
    for row in rows:
        result[row["key"]] = row["value"]
    return result


def log_activity(conn: sqlite3.Connection, action: str, details: str, category: str = "system") -> None:
    conn.execute(
        "INSERT INTO activities (action, details, category, created_at) VALUES (?, ?, ?, ?)",
        (action, details, category, utc_now()),
    )


def init_db(force_reseed: bool = False) -> None:
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_code TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                email TEXT,
                department TEXT NOT NULL,
                semester INTEGER NOT NULL DEFAULT 1,
                attendance REAL NOT NULL,
                study_hours REAL NOT NULL,
                assignments_completed REAL NOT NULL,
                previous_score REAL NOT NULL,
                lms_logins INTEGER NOT NULL DEFAULT 5,
                math_score REAL NOT NULL,
                science_score REAL NOT NULL,
                english_score REAL NOT NULL,
                cs_score REAL NOT NULL,
                history_score REAL NOT NULL,
                average_marks REAL NOT NULL,
                grade TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'manual',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS historical_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                cohort_term TEXT NOT NULL,
                attendance REAL NOT NULL,
                study_hours REAL NOT NULL,
                assignments_completed REAL NOT NULL,
                previous_score REAL NOT NULL,
                lms_logins INTEGER NOT NULL,
                final_score REAL NOT NULL,
                at_risk INTEGER NOT NULL,
                is_synthetic_demo INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS historical_trends (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                term TEXT UNIQUE NOT NULL,
                avg_marks REAL NOT NULL,
                avg_attendance REAL NOT NULL,
                pass_rate REAL NOT NULL,
                at_risk_count INTEGER NOT NULL,
                student_count INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS activities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                action TEXT NOT NULL,
                details TEXT NOT NULL,
                category TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS upload_batches (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                target_type TEXT NOT NULL,
                total_rows INTEGER NOT NULL,
                valid_rows INTEGER NOT NULL,
                imputed_cells INTEGER NOT NULL,
                rejected_rows INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )

        if force_reseed:
            conn.executescript(
                """
                DELETE FROM students;
                DELETE FROM historical_records;
                DELETE FROM historical_trends;
                DELETE FROM activities;
                DELETE FROM upload_batches;
                DELETE FROM settings;
                """
            )

        for k, v in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
                (k, v),
            )

        student_count = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        if student_count == 0:
            _seed_students(conn)

        hist_count = conn.execute("SELECT COUNT(*) FROM historical_records").fetchone()[0]
        if hist_count == 0:
            _seed_historical_records(conn)

        trend_count = conn.execute("SELECT COUNT(*) FROM historical_trends").fetchone()[0]
        if trend_count == 0:
            _seed_historical_trends(conn)

        act_count = conn.execute("SELECT COUNT(*) FROM activities").fetchone()[0]
        if act_count == 0:
            log_activity(conn, "Platform Initialized", "Seeded 54 sample student profiles and 240 historical cohort records for demonstration.", "system")
            log_activity(conn, "Threshold Policy Active", "At-risk alert triggers at < 60% marks or < 75% attendance.", "system")

        conn.commit()
    finally:
        conn.close()


def _seed_students(conn: sqlite3.Connection) -> None:
    sample_students = [
        ("STU-1001", "Aarav Sharma", "aarav.sharma@edupulse.edu", "Computer Science", 4, 93, 18, 95, 86, 11, 91, 88, 84, 95, 82),
        ("STU-1002", "Maya Lin", "maya.lin@edupulse.edu", "Data Science", 3, 89, 15, 90, 82, 9, 86, 84, 88, 91, 79),
        ("STU-1003", "Liam O'Connor", "liam.oconnor@edupulse.edu", "Computer Science", 5, 64, 6, 58, 61, 3, 52, 55, 63, 60, 54),
        ("STU-1004", "Sofia Rodriguez", "sofia.rodriguez@edupulse.edu", "Mathematics", 2, 96, 21, 98, 92, 13, 96, 91, 89, 88, 90),
        ("STU-1005", "Ethan Brooks", "ethan.brooks@edupulse.edu", "Information Tech", 4, 71, 8, 66, 65, 4, 58, 62, 68, 64, 61),
        ("STU-1006", "Priya Nair", "priya.nair@edupulse.edu", "Data Science", 6, 85, 14, 88, 79, 8, 82, 85, 81, 87, 78),
        ("STU-1007", "Noah Kim", "noah.kim@edupulse.edu", "Computer Science", 2, 58, 4, 48, 55, 2, 44, 49, 58, 53, 51),
        ("STU-1008", "Zara Al-Mansoor", "zara.almansoor@edupulse.edu", "Mathematics", 5, 91, 17, 92, 85, 10, 92, 86, 84, 83, 88),
        ("STU-1009", "Lucas Bennett", "lucas.bennett@edupulse.edu", "Information Tech", 3, 77, 10, 74, 71, 6, 68, 70, 76, 73, 69),
        ("STU-1010", "Ananya Verma", "ananya.verma@edupulse.edu", "Computer Science", 4, 88, 16, 91, 83, 9, 84, 82, 86, 90, 80),
        ("STU-1011", "Daniel Foster", "daniel.foster@edupulse.edu", "Data Science", 1, 68, 7, 61, 64, 4, 56, 59, 65, 62, 57),
        ("STU-1012", "Chloe Dubois", "chloe.dubois@edupulse.edu", "Mathematics", 6, 94, 19, 96, 89, 12, 94, 89, 91, 85, 87),
        ("STU-1013", "Rohan Kulkarni", "rohan.kulkarni@edupulse.edu", "Computer Science", 3, 79, 12, 80, 75, 7, 74, 76, 72, 81, 71),
        ("STU-1014", "Hannah Sato", "hannah.sato@edupulse.edu", "Information Tech", 2, 83, 13, 84, 77, 8, 76, 79, 85, 82, 78),
        ("STU-1015", "Marcus Vance", "marcus.vance@edupulse.edu", "Data Science", 5, 62, 5, 52, 58, 3, 49, 53, 60, 56, 54),
        ("STU-1016", "Elena Popova", "elena.popova@edupulse.edu", "Mathematics", 4, 90, 16, 89, 84, 10, 89, 85, 83, 81, 86),
        ("STU-1017", "Kabir Mehta", "kabir.mehta@edupulse.edu", "Computer Science", 1, 74, 9, 72, 69, 5, 65, 68, 73, 75, 66),
        ("STU-1018", "Grace Okafor", "grace.okafor@edupulse.edu", "Information Tech", 5, 87, 15, 86, 81, 9, 80, 83, 87, 84, 82),
        ("STU-1019", "Nadia Kowalski", "nadia.kowalski@edupulse.edu", "Data Science", 3, 92, 17, 94, 88, 11, 89, 90, 85, 93, 81),
        ("STU-1020", "Owen Gallagher", "owen.gallagher@edupulse.edu", "Computer Science", 6, 78, 11, 77, 73, 6, 71, 74, 75, 79, 68),
        ("STU-1021", "Sienna Morales", "sienna.morales@edupulse.edu", "Mathematics", 2, 86, 14, 88, 80, 8, 87, 81, 79, 76, 83),
        ("STU-1022", "Tariq Hassan", "tariq.hassan@edupulse.edu", "Information Tech", 4, 66, 6, 59, 62, 3, 54, 57, 64, 61, 55),
        ("STU-1023", "Mei-Ling Wu", "meiling.wu@edupulse.edu", "Data Science", 5, 95, 20, 97, 91, 12, 93, 92, 88, 96, 86),
        ("STU-1024", "Caleb Wright", "caleb.wright@edupulse.edu", "Computer Science", 1, 72, 8, 69, 67, 5, 61, 64, 70, 68, 63),
        ("STU-1025", "Isabella Rossi", "isabella.rossi@edupulse.edu", "Mathematics", 3, 89, 15, 90, 84, 9, 90, 84, 86, 82, 85),
        ("STU-1026", "Devansh Patel", "devansh.patel@edupulse.edu", "Computer Science", 4, 84, 13, 85, 78, 8, 81, 79, 77, 88, 75),
        ("STU-1027", "Freya Lindqvist", "freya.lindqvist@edupulse.edu", "Data Science", 2, 91, 16, 92, 86, 10, 88, 87, 89, 90, 82),
        ("STU-1028", "Julian Carter", "julian.carter@edupulse.edu", "Information Tech", 5, 61, 5, 51, 56, 2, 48, 52, 59, 55, 50),
        ("STU-1029", "Yuki Takahashi", "yuki.takahashi@edupulse.edu", "Computer Science", 6, 94, 19, 95, 89, 12, 92, 90, 86, 97, 84),
        ("STU-1030", "Amara Mensah", "amara.mensah@edupulse.edu", "Mathematics", 1, 80, 12, 81, 74, 7, 78, 75, 77, 72, 74),
        ("STU-1031", "Victor Petrov", "victor.petrov@edupulse.edu", "Data Science", 4, 75, 9, 73, 70, 5, 67, 71, 69, 76, 65),
        ("STU-1032", "Layla Haddad", "layla.haddad@edupulse.edu", "Information Tech", 3, 88, 15, 89, 82, 9, 82, 84, 88, 86, 80),
        ("STU-1033", "Samuel Osei", "samuel.osei@edupulse.edu", "Computer Science", 2, 69, 7, 63, 64, 4, 57, 60, 66, 63, 58),
        ("STU-1034", "Clara Lindholm", "clara.lindholm@edupulse.edu", "Mathematics", 5, 93, 18, 94, 87, 11, 95, 88, 85, 84, 89),
        ("STU-1035", "Arjun Malhotra", "arjun.malhotra@edupulse.edu", "Data Science", 6, 82, 13, 83, 77, 7, 79, 81, 76, 84, 74),
        ("STU-1036", "Eva Novak", "eva.novak@edupulse.edu", "Information Tech", 1, 76, 10, 75, 72, 6, 69, 72, 78, 74, 70),
        ("STU-1037", "Mateo Silva", "mateo.silva@edupulse.edu", "Computer Science", 3, 59, 4, 49, 54, 2, 46, 50, 57, 52, 49),
        ("STU-1038", "Noor Al-Khaled", "noor.alkhaled@edupulse.edu", "Mathematics", 4, 87, 15, 88, 81, 9, 86, 82, 84, 80, 83),
        ("STU-1039", "Benjamin Clarke", "benjamin.clarke@edupulse.edu", "Data Science", 2, 81, 12, 80, 76, 7, 75, 78, 79, 82, 73),
        ("STU-1040", "Sora Watanabe", "sora.watanabe@edupulse.edu", "Information Tech", 5, 90, 16, 91, 85, 10, 85, 87, 89, 88, 84),
        ("STU-1041", "Diya Krishnan", "diya.krishnan@edupulse.edu", "Computer Science", 3, 92, 18, 93, 87, 11, 90, 89, 86, 94, 83),
        ("STU-1042", "Gabriel Costa", "gabriel.costa@edupulse.edu", "Data Science", 1, 67, 6, 60, 62, 3, 55, 58, 63, 61, 56),
        ("STU-1043", "Hana Kovacs", "hana.kovacs@edupulse.edu", "Mathematics", 6, 85, 14, 86, 79, 8, 84, 80, 82, 78, 81),
        ("STU-1044", "Isaac Goldstein", "isaac.goldstein@edupulse.edu", "Information Tech", 2, 73, 9, 71, 68, 5, 64, 67, 72, 70, 66),
        ("STU-1045", "Fatima Zahra", "fatima.zahra@edupulse.edu", "Computer Science", 4, 89, 16, 90, 83, 10, 86, 85, 84, 91, 80),
        ("STU-1046", "Leo Fernandez", "leo.fernandez@edupulse.edu", "Data Science", 5, 63, 5, 54, 59, 3, 51, 54, 61, 57, 53),
        ("STU-1047", "Min-Ji Park", "minji.park@edupulse.edu", "Mathematics", 3, 95, 20, 96, 90, 12, 95, 91, 88, 87, 90),
        ("STU-1048", "Oscar Nilsson", "oscar.nilsson@edupulse.edu", "Information Tech", 4, 78, 11, 77, 73, 6, 71, 74, 79, 76, 72),
        ("STU-1049", "Riya Deshmukh", "riya.deshmukh@edupulse.edu", "Computer Science", 2, 86, 14, 87, 80, 8, 82, 83, 81, 89, 77),
        ("STU-1050", "Theo Laurent", "theo.laurent@edupulse.edu", "Data Science", 3, 79, 11, 78, 74, 6, 73, 76, 74, 80, 71),
        ("STU-1051", "Aisha Bello", "aisha.bello@edupulse.edu", "Mathematics", 1, 91, 17, 92, 85, 10, 91, 87, 85, 83, 86),
        ("STU-1052", "Dylan Mercer", "dylan.mercer@edupulse.edu", "Information Tech", 6, 65, 6, 57, 60, 3, 53, 56, 62, 59, 54),
        ("STU-1053", "Kira Volkova", "kira.volkova@edupulse.edu", "Computer Science", 5, 88, 15, 89, 82, 9, 85, 84, 82, 90, 79),
        ("STU-1054", "Mateusz Nowak", "mateusz.nowak@edupulse.edu", "Data Science", 4, 83, 13, 84, 78, 8, 79, 82, 77, 85, 76),
    ]
    now = utc_now()
    for row in sample_students:
        code, name, email, dept, sem, att, hrs, assign, prev, lms, m, s, e, cs, h = row
        avg = round((m + s + e + cs + h) / 5.0, 2)
        grade = compute_grade(avg)
        risk = compute_risk_level(avg, att)
        conn.execute(
            """
            INSERT INTO students (
                student_code, name, email, department, semester, attendance,
                study_hours, assignments_completed, previous_score, lms_logins,
                math_score, science_score, english_score, cs_score, history_score,
                average_marks, grade, risk_level, source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sample', ?, ?)
            """,
            (code, name, email, dept, sem, att, hrs, assign, prev, lms, m, s, e, cs, h, avg, grade, risk, now, now),
        )


def _seed_historical_records(conn: sqlite3.Connection) -> None:
    """
    Generate 240 synthetic historical cohort records with realistic noise.
    Strictly separates behavioral/prior predictors from final_score outcome
    so ML training avoids data leakage.
    """
    rng = np.random.default_rng(42)
    terms = ["Spring 2024", "Fall 2024", "Spring 2025", "Fall 2025", "Spring 2026"]
    records = []
    for i in range(240):
        term = terms[i % len(terms)]
        attendance = float(np.clip(rng.normal(80, 12), 42, 100))
        study_hours = float(np.clip(rng.normal(12.5, 5.0), 2, 28))
        assignments = float(np.clip(attendance * 0.72 + rng.normal(18, 10), 25, 100))
        previous_score = float(np.clip(rng.normal(73, 12), 38, 98))
        lms_logins = int(np.clip(round(study_hours * 0.55 + rng.normal(1.2, 1.8)), 1, 18))

        noise = rng.normal(0, 4.2)
        final_score = (
            0.28 * attendance
            + 0.34 * previous_score
            + 0.22 * assignments
            + 0.72 * study_hours
            + 0.45 * lms_logins
            - 5.0
            + noise
        )
        final_score = float(np.clip(round(final_score, 2), 28, 99))
        at_risk = 1 if (final_score < 60.0 or attendance < 75.0) else 0
        records.append(
            (
                term,
                round(attendance, 1),
                round(study_hours, 1),
                round(assignments, 1),
                round(previous_score, 1),
                lms_logins,
                final_score,
                at_risk,
                1,
            )
        )

    conn.executemany(
        """
        INSERT INTO historical_records (
            cohort_term, attendance, study_hours, assignments_completed,
            previous_score, lms_logins, final_score, at_risk, is_synthetic_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        records,
    )


def _seed_historical_trends(conn: sqlite3.Connection) -> None:
    trends = [
        ("Spring 2024", 71.4, 78.2, 76.0, 12, 50),
        ("Fall 2024", 73.1, 79.8, 79.2, 10, 48),
        ("Spring 2025", 74.8, 80.5, 81.5, 9, 54),
        ("Fall 2025", 76.2, 82.1, 83.0, 8, 52),
        ("Spring 2026", 77.5, 83.4, 85.4, 7, 48),
    ]
    conn.executemany(
        """
        INSERT INTO historical_trends (term, avg_marks, avg_attendance, pass_rate, at_risk_count, student_count)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        trends,
    )
