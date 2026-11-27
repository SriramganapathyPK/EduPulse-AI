import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Printer, UserCheck, Building2 } from 'lucide-react';
import { api } from '../api';
import { RiskBadge, LoadingState, ErrorBanner } from '../components/UI';

export default function ReportsPage() {
  const [students, setStudents]               = useState([]);
  const [selectedStudentId, setSelectedId]    = useState('');
  const [studentPreview, setStudentPreview]   = useState(null);
  const [facultyPreview, setFacultyPreview]   = useState(null);
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError('');
      try {
        const [stuList, facReport] = await Promise.all([api.getStudents(), api.getFacultyReportJson()]);
        setStudents(stuList);
        setFacultyPreview(facReport);
        if (stuList.length > 0) {
          setSelectedId(String(stuList[0].id));
          setStudentPreview(await api.getStudentReportJson(stuList[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSelectStudent = async (id) => {
    setSelectedId(id);
    if (!id) return;
    try { setStudentPreview(await api.getStudentReportJson(id)); }
    catch (err) { setError(err.message); }
  };

  if (loading) return <LoadingState message="Preparing downloadable faculty & student reports…" />;
  if (error) return <ErrorBanner error={error} />;

  return (
    <div className="space-y-6 animate-fade-up">

      {/* Download Cards */}
      <div className="no-print grid md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Faculty Cohort Performance Report</h2>
              <p className="text-xs text-slate-500 mt-0.5">Complete roster metrics, subject marks, grades, and risk status</p>
            </div>
          </div>

          {facultyPreview && (
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Students</p>
                <p className="font-extrabold text-lg text-slate-900 dark:text-white">{facultyPreview.total_students}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Avg Marks</p>
                <p className="font-extrabold text-lg text-slate-900 dark:text-white">{facultyPreview.average_marks}%</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase text-slate-400">At-Risk</p>
                <p className="font-extrabold text-lg text-rose-500">{facultyPreview.at_risk_count}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <a href={api.getFacultyReportCsvUrl()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-violet-sm transition-colors">
              <FileSpreadsheet className="w-4 h-4" /> Download Faculty CSV
            </a>
            <button onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold hover:border-violet-500 transition-colors">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Individual Student Report</h2>
              <p className="text-xs text-slate-500 mt-0.5">Subject breakdown, ML forecast, and weekly study plan</p>
            </div>
          </div>

          <select value={selectedStudentId} onChange={(e) => handleSelectStudent(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm font-semibold focus:outline-none focus:border-violet-500">
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.student_code}) — {s.average_marks}%
              </option>
            ))}
          </select>

          {selectedStudentId && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a href={api.getStudentReportCsvUrl(selectedStudentId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-semibold transition-colors">
                <FileDown className="w-4 h-4" /> Download Student CSV
              </a>
              <button onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold hover:border-violet-500 transition-colors">
                <Printer className="w-4 h-4" /> Print Student Sheet
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Printable Preview */}
      {studentPreview && (
        <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-navy-800 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                {studentPreview.institution} · {studentPreview.term}
              </p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                Student Performance Summary: {studentPreview.student.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {studentPreview.student.student_code} · {studentPreview.student.department} · Generated {studentPreview.generated_at} UTC
              </p>
            </div>
            <RiskBadge level={studentPreview.student.risk_level} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['Mathematics', studentPreview.student.math_score],
              ['Science', studentPreview.student.science_score],
              ['English', studentPreview.student.english_score],
              ['Comp Science', studentPreview.student.cs_score],
              ['History', studentPreview.student.history_score],
            ].map(([subj, val]) => (
              <div key={subj} className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800 text-center">
                <p className="text-xs text-slate-500">{subj}</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">{val}%</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800 space-y-1.5">
              <p className="font-bold text-sm text-slate-900 dark:text-white">ML Prediction Summary</p>
              <p className="text-slate-600 dark:text-slate-300">Predicted Final Score: <strong className="text-violet-600 dark:text-violet-400">{studentPreview.ml_prediction.predicted_score}%</strong></p>
              <p className="text-slate-600 dark:text-slate-300">ML At-Risk Probability: <strong>{studentPreview.ml_prediction.risk_probability}%</strong></p>
              <p className="text-slate-400">Model Dataset: {studentPreview.ml_prediction.dataset_mode}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800 space-y-1.5">
              <p className="font-bold text-sm text-slate-900 dark:text-white">Key Intervention Focus</p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{studentPreview.recommendations.behavioral_actions[0]?.action}</p>
              <p className="text-violet-600 dark:text-violet-400 font-semibold">
                Target Study Load: {studentPreview.recommendations.recommended_weekly_hours} hrs/week
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
