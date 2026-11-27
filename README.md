# EduPulse AI — Student Performance Prediction & Personalized Learning Platform

Full-stack academic analytics and early-warning MVP built with **React, Vite, Tailwind CSS, Recharts, Lucide React** on the frontend and **Python, FastAPI, Pandas, NumPy, Scikit-learn, SQLite** on the backend.

## Project Structure
- `backend/` — FastAPI REST API (`main.py`), SQLite persistence (`database.py`, `edupulse.db`), leakage-safe Scikit-learn pipeline (`ml_engine.py`), personalized study-plan generator (`recommendations.py`), and rule-based/LLM academic chatbot (`chatbot.py`).
- `frontend/` — React + Vite + Tailwind CSS SaaS interface with collapsible sidebar, light/dark mode, Recharts dashboards, ML simulator, and downloadable reports.

## Database & Sample Data Initialization
On FastAPI startup (`on_startup()`), `init_db()` automatically creates `backend/edupulse.db` if missing and seeds:
- **54 sample student profiles** (`STU-1001`–`STU-1054`) across Computer Science, Data Science, Mathematics, and Information Tech.
- **240 labeled synthetic historical cohort records** for Scikit-learn training (`Synthetic Demonstration Cohort`).
- **5 historical term trend snapshots** (`Spring 2024`–`Spring 2026`).

## Exact Local Startup Commands

Open **two terminals** in the project root (`EduPulse-AI/`):

### Terminal 1 — Start the FastAPI Backend
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8000
```
- **Backend API Base**: `http://127.0.0.1:8000`
- **Interactive Swagger API Docs**: `http://127.0.0.1:8000/docs`

### Terminal 2 — Start the Vite Frontend
```powershell
cd frontend
npm run dev
```
- **Frontend Web App**: `http://localhost:5173`

*(Note: This setup runs locally on your machine; it is not deployed to a remote cloud host.)*

## How to Demonstrate All Major Features
1. **Landing Page** (`http://localhost:5173`): Review the hero overview, live cohort preview card, and click **Get Started Now** or **Launch Platform**.
2. **Dashboard**: View live SQLite-computed KPIs (54 students, average marks, average attendance, high-risk count), the **ML Performance Forecast** strip, subject comparison bar chart, risk donut chart, historical trends, high-risk watchlist, and recent activities.
3. **Students (CRUD & Profiles)**: Search/filter students, click **Add Student** or **Edit** to see automatic average/grade/risk recalculation, and click the eye icon to open a student's radar chart and ML risk forecast.
4. **CSV / Excel Upload**: Download the **Student Template** or **Historical ML Template**, upload a `.csv` or `.xlsx` file (even with missing cells), and inspect the validation summary (valid rows, median-imputed cells, rejected rows) and preview table.
5. **Analytics**: Explore subject pass rates, grade distribution, attendance-vs-marks scatter plot, historical term trends, and the side-by-side student comparison selector.
6. **ML Predictor**: Review held-out test metrics (Accuracy, Precision, Recall, F1, ROC-AUC, R², MAE), confusion matrix, feature importances, leakage-prevention notice, and test the **What-If Simulator** sliders.
7. **Study Plans**: Select any student to inspect their data-backed performance analysis, weak subjects, targeted activities, and 7-day (`Monday`–`Sunday`) study schedule.
8. **AI Assistant**: Ask questions like *"Who is at high risk?"*, *"Create a weekly study plan for Noah Kim"*, or *"How accurate is the ML model?"* (runs in **Rule-Based Assistant (Demo Mode)** using live SQLite data unless `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured).
9. **Reports**: Download **Faculty Cohort CSV** or **Individual Student CSV** reports, or use **Print / Save PDF** for formatted printable sheets.
10. **Settings**: Toggle light/dark mode, adjust at-risk marks/attendance thresholds (recalculates all students in SQLite), optionally configure an LLM key, or click **Reset Demo Dataset**.
