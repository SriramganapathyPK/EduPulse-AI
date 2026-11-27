import React, { useEffect, useState } from 'react';
import { Sparkles, BookOpen, Calendar, CheckCircle2, Printer, Target } from 'lucide-react';
import { api } from '../api';
import { RiskBadge, LoadingState, ErrorBanner, EmptyState } from '../components/UI';

export default function RecommendationsPage({ preselectedStudentId }) {
  const [plans, setPlans]       = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await api.getRecommendations();
      setPlans(res.plans || []);
      if (preselectedStudentId) setSelectedId(String(preselectedStudentId));
      else if (res.plans?.length > 0) setSelectedId(String(res.plans[0].student_id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [preselectedStudentId]);

  if (loading) return <LoadingState message="Generating personalized study plans from student records…" />;
  if (error) return <ErrorBanner error={error} onRetry={load} />;

  const activePlan = plans.find((p) => String(p.student_id) === selectedId) || plans[0];

  if (!activePlan) {
    return (
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl shadow-card">
        <EmptyState icon={Sparkles} title="No study plans available" description="Add or upload student records first to generate personalized study plans." />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">

      {/* Selector Bar */}
      <div className="no-print bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Personalized Learning &amp; Weekly Study Plans</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Generated dynamically from each student&apos;s actual marks &amp; attendance</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select value={String(activePlan.student_id)} onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm font-semibold focus:outline-none focus:border-violet-500">
            {plans.map((p) => (
              <option key={p.student_id} value={p.student_id}>
                {p.name} ({p.average_marks}% · {p.risk_level} Risk)
              </option>
            ))}
          </select>
          <button onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 hover:border-violet-500 text-xs font-semibold transition-colors">
            <Printer className="w-4 h-4" /> Print Plan
          </button>
        </div>
      </div>

      {/* Student Banner */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{activePlan.name}</h3>
              <RiskBadge level={activePlan.risk_level} />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activePlan.student_code} · {activePlan.department} · Mode: <strong className="text-slate-700 dark:text-slate-300">{activePlan.focus_mode}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-center">
            <div className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-100 dark:border-navy-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Current Avg</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">{activePlan.average_marks}%</p>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-100 dark:border-navy-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Attendance</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">{activePlan.attendance}%</p>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-violet-600/10 border border-violet-500/20 text-violet-700 dark:text-violet-300">
              <p className="text-[10px] font-semibold uppercase tracking-wider">Target Study</p>
              <p className="text-lg font-extrabold">{activePlan.recommended_weekly_hours} hrs/wk</p>
            </div>
          </div>
        </div>

        {activePlan.explanation && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="text-slate-900 dark:text-white">Performance Analysis: </strong>
            {activePlan.explanation}
          </div>
        )}
      </div>

      {/* Weak Subjects + Behavioral Actions */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3.5">
          <h3 className="font-bold text-xs uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-violet-600" /> Weak Subjects &amp; Suggested Activities
          </h3>
          {activePlan.weak_subjects.map((ws) => (
            <div key={ws.subject} className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-[15px] text-slate-900 dark:text-white">{ws.subject}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Current: <strong className="text-slate-700 dark:text-slate-200">{ws.current_score}%</strong> → Target: <strong className="text-violet-600 dark:text-violet-400">{ws.target_score}%</strong>
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  ws.priority === 'Critical'
                    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : ws.priority === 'High'
                    ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                }`}>
                  {ws.priority} Priority
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {ws.activities.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{act}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <h3 className="font-bold text-xs uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-500" /> Habit &amp; Behavioral Interventions
          </h3>
          <div className="space-y-3">
            {activePlan.behavioral_actions.map((ba, i) => (
              <div key={i} className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-4 shadow-card">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{ba.area}</span>
                  <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">{ba.metric}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ba.action}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7-Day Weekly Study Plan */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
        <h3 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Calendar className="w-4 h-4 text-violet-600" /> 7-Day Personalized Weekly Study Schedule
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {activePlan.weekly_study_plan.map((day) => (
            <div key={day.day} className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800 space-y-1.5 card-hover">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">{day.day}</span>
                <span className="px-2 py-0.5 rounded-md bg-violet-600/12 text-violet-600 dark:text-violet-300 text-[11px] font-semibold">
                  {day.duration}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{day.focus}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{day.task}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
