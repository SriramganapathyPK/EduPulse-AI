import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ScatterChart, Scatter, ZAxis, LineChart, Line, Legend,
} from 'recharts';
import { BarChart3, Users, TrendingUp, GitCompare } from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, ChartSkeleton, CHART_TOOLTIP_STYLE, CHART_COLORS } from '../components/UI';

export default function AnalyticsPage() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [studentA, setStudentA] = useState('');
  const [studentB, setStudentB] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await api.getAnalytics();
      setData(res);
      if (res.students?.length >= 2) {
        setStudentA(String(res.students[0].id));
        setStudentB(String(res.students[res.students.length - 1].id));
      } else if (res.students?.length === 1) {
        setStudentA(String(res.students[0].id));
        setStudentB(String(res.students[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="space-y-5 animate-fade-up">
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
      </div>
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
        <div className="lg:col-span-6 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
      </div>
    </div>
  );

  if (error) return <ErrorBanner error={error} onRetry={load} />;
  if (!data) return null;

  const sA = data.students.find((s) => String(s.id) === studentA);
  const sB = data.students.find((s) => String(s.id) === studentB);

  const comparisonData = sA && sB ? [
    { metric: 'Math',       [sA.name]: sA.math_score,    [sB.name]: sB.math_score },
    { metric: 'Science',    [sA.name]: sA.science_score, [sB.name]: sB.science_score },
    { metric: 'English',    [sA.name]: sA.english_score, [sB.name]: sB.english_score },
    { metric: 'Comp Sci',   [sA.name]: sA.cs_score,      [sB.name]: sB.cs_score },
    { metric: 'History',    [sA.name]: sA.history_score, [sB.name]: sB.history_score },
    { metric: 'Attendance', [sA.name]: sA.attendance,    [sB.name]: sB.attendance },
  ] : [];

  return (
    <div className="space-y-5 animate-fade-up">

      {/* Row 1: Subject Breakdown & Grade Distribution */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-violet-600" /> Subject Performance &amp; Pass Rates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Average mark and pass percentage across enrolled students</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subject_performance} margin={{ top: 10, right: 12, left: -18, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(124,58,237,0.06)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="average" name="Avg Score (%)" fill={CHART_COLORS.violet} radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="pass_rate" name="Pass Rate (%)" fill={CHART_COLORS.emerald} radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="mb-4">
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-500" /> Grade Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Student count per letter grade tier</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.grade_distribution} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
                <XAxis dataKey="grade" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                <Bar dataKey="count" name="Students" fill={CHART_COLORS.indigo} radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Attendance Scatter & Historical Trends */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="mb-4">
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Attendance vs. Academic Marks</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bubble size reflects weekly study hours</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} />
                <XAxis type="number" dataKey="attendance" name="Attendance" unit="%" domain={[40, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="number" dataKey="average_marks" name="Avg Marks" unit="%" domain={[40, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <ZAxis type="number" dataKey="study_hours" range={[60, 260]} name="Study Hrs" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={CHART_TOOLTIP_STYLE} />
                <Scatter name="Students" data={data.attendance_scatter} fill={CHART_COLORS.violet} fillOpacity={0.8} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="mb-4">
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" /> Historical Term Trends
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Cohort pass rate and average marks over consecutive terms</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.historical_trends} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
                <XAxis dataKey="term" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="avg_marks" name="Avg Marks (%)" stroke={CHART_COLORS.violet} strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="pass_rate" name="Pass Rate (%)" stroke={CHART_COLORS.emerald} strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Department Comparison + Student Comparison */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-violet-600" /> Side-by-Side Student Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Compare subject mastery and attendance between any two students</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select value={studentA} onChange={(e) => setStudentA(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-xs font-semibold focus:outline-none focus:border-violet-500">
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.average_marks}%)</option>
              ))}
            </select>
            <span className="text-xs font-bold text-slate-400">vs</span>
            <select value={studentB} onChange={(e) => setStudentB(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-xs font-semibold focus:outline-none focus:border-violet-500">
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.average_marks}%)</option>
              ))}
            </select>
          </div>
        </div>

        {sA && sB && (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(124,58,237,0.06)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey={sA.name} fill={CHART_COLORS.violet} radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey={sB.name} fill={CHART_COLORS.blue} radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
