import React, { useEffect, useState } from 'react';
import {
  Users, Award, CalendarCheck, AlertTriangle,
  ArrowUpRight, Clock, ChevronRight, Activity, BrainCircuit,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell, ReferenceLine,
} from 'recharts';
import { api } from '../api';
import {
  StatCard, RiskBadge, GradeBadge, LoadingState, ErrorBanner,
  CardSkeleton, ChartSkeleton, CHART_TOOLTIP_STYLE, CHART_COLORS,
} from '../components/UI';

const PASS_COLOR = CHART_COLORS.violet;
const ATTEND_COLOR = CHART_COLORS.emerald;

const CustomDot = ({ cx, cy, value }) => (
  value
    ? <circle cx={cx} cy={cy} r={4} fill={PASS_COLOR} stroke="white" strokeWidth={2} />
    : null
);

export default function DashboardPage({ onNavigate, onSelectStudent }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try { setData(await api.getDashboard()); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0,1,2,3].map(i => <CardSkeleton key={i} />)}
      </div>
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <ChartSkeleton height="h-72" />
        </div>
      </div>
    </div>
  );

  if (error) return <ErrorBanner error={error} onRetry={load} />;
  if (!data) return null;

  const { kpis, ml_summary, subject_comparison, risk_distribution, trends, at_risk_watchlist, recent_activities } = data;

  return (
    <div className="space-y-5 animate-fade-up">

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={kpis.total_students}
          subtitle={`${kpis.pass_rate}% cohort pass rate`}
          icon={Users} accent="violet"
          trend="up" trendLabel="Live SQLite count"
        />
        <StatCard
          title="Average Marks"
          value={`${kpis.average_marks}%`}
          subtitle="Across 5 core subjects"
          icon={Award} accent="blue"
        />
        <StatCard
          title="Avg Attendance"
          value={`${kpis.average_attendance}%`}
          subtitle="Current cohort attendance"
          icon={CalendarCheck} accent="emerald"
        />
        <StatCard
          title="High-Risk Students"
          value={kpis.at_risk_students}
          subtitle={`${kpis.medium_risk_students} medium-risk watchlist`}
          icon={AlertTriangle} accent="rose"
          trend={kpis.at_risk_students > 3 ? 'down' : 'up'}
          trendLabel={kpis.at_risk_students > 3 ? 'Needs attention' : 'Under control'}
        />
      </div>

      {/* ── ML Early-Warning Integration Strip ── */}
      {ml_summary && (
        <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-4 sm:p-5 shadow-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400 shrink-0">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">ML Performance Forecast</h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  ml_summary.is_demo_dataset
                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                }`}>
                  {ml_summary.dataset_mode}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Top Driver: <strong className="text-slate-700 dark:text-slate-200">{ml_summary.top_factor}</strong> ({ml_summary.top_factor_pct}%) · Held-out Test Accuracy: <strong>{ml_summary.accuracy}%</strong> · R²: <strong>{ml_summary.r2_score}</strong>
              </p>
              {ml_summary.evaluation_warning && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">{ml_summary.evaluation_warning}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 text-xs">
              <span className="text-slate-500">Cohort Predicted Avg:</span>{' '}
              <strong className="text-violet-600 dark:text-violet-400">{ml_summary.avg_predicted_score}%</strong>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-xs">
              <span className="text-rose-600 dark:text-rose-400 font-semibold">{ml_summary.ml_at_risk_count} ML Flagged High-Risk</span>
            </div>
            <button onClick={() => onNavigate('ml')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors">
              Open ML Predictor <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Charts Row 1 ── */}
      <div className="grid lg:grid-cols-12 gap-5">

        {/* Subject Comparison */}
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Subject Performance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Average vs highest score across cohort</p>
            </div>
            <button onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
              Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subject_comparison} margin={{ top: 5, right: 10, left: -20, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(124,58,237,0.06)' }} />
                <Bar dataKey="average" name="Cohort Avg (%)" fill={CHART_COLORS.violet} radius={[5,5,0,0]} maxBarSize={36} />
                <Bar dataKey="lowest" name="Lowest (%)" fill={CHART_COLORS.rose} radius={[5,5,0,0]} maxBarSize={36} opacity={0.6} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Risk Distribution</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Policy-based status breakdown</p>
            </div>
            <button onClick={() => onNavigate('ml')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
              ML <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col items-center">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={risk_distribution} dataKey="value" nameKey="name"
                    cx="50%" cy="50%" innerRadius={48} outerRadius={76}
                    paddingAngle={4} strokeWidth={0}>
                    {risk_distribution.map((e) => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 w-full mt-1">
              {risk_distribution.map((item) => (
                <div key={item.name} className="text-center p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800">
                  <span className="inline-block w-2.5 h-2.5 rounded-full mb-1" style={{ backgroundColor: item.color }} />
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-tight">{item.name}</p>
                  <p className="text-lg font-extrabold text-slate-900 dark:text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Historical Trends ── */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Cohort Performance Trends</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Average marks &amp; attendance across historical terms → current live cohort</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-violet-600/10 text-violet-600 dark:text-violet-400 text-[11px] font-semibold flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" /> Live data appended
          </span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trends} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gMarks" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS.violet} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={CHART_COLORS.violet} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gAttend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.2} />
                  <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
              <XAxis dataKey="term" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="avg_marks" name="Avg Marks (%)"
                stroke={CHART_COLORS.violet} strokeWidth={2.5} fill="url(#gMarks)"
                dot={<CustomDot />} activeDot={{ r: 5, fill: CHART_COLORS.violet }} />
              <Area type="monotone" dataKey="avg_attendance" name="Avg Attendance (%)"
                stroke={CHART_COLORS.emerald} strokeWidth={2} fill="url(#gAttend)"
                dot={false} activeDot={{ r: 4, fill: CHART_COLORS.emerald }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Bottom Row ── */}
      <div className="grid lg:grid-cols-12 gap-5">

        {/* At-Risk Watchlist */}
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl shadow-card overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">High-Risk Intervention Watchlist</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Students requiring immediate study plan support</p>
            </div>
            <button onClick={() => onNavigate('students')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1">
              All Students <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {at_risk_watchlist.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              🎉 No high-risk students under current thresholds
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 dark:bg-navy-800/50">
                <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-500">
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold hidden sm:table-cell">Dept</th>
                  <th className="px-4 py-3 font-semibold">Marks</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">ML Forecast</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-navy-800">
                {at_risk_watchlist.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white text-sm">{s.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{s.student_code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">{s.department}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-bold text-rose-600 dark:text-rose-400 text-sm">{s.average_marks}%</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs hidden md:table-cell">
                      {s.predicted_score != null ? (
                        <span className="font-semibold text-violet-600 dark:text-violet-400">
                          {s.predicted_score}% <span className="text-slate-400 font-normal">({s.risk_probability}% risk)</span>
                        </span>
                      ) : `${s.attendance}%`}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button onClick={() => onSelectStudent(s.id)}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-semibold
                          bg-violet-600/10 text-violet-600 dark:text-violet-300
                          hover:bg-violet-600 hover:text-white transition-all duration-150">
                        View Plan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Recent Activity</h2>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-[11px] font-semibold text-slate-500">
              {recent_activities.length} events
            </span>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {recent_activities.map((act, i) => (
              <div key={act.id}
                className={`p-3.5 rounded-xl border transition-colors
                  ${i === 0
                    ? 'bg-violet-600/5 border-violet-500/20'
                    : 'bg-slate-50 dark:bg-navy-800/50 border-slate-100 dark:border-navy-800'}`}>
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{act.action}</span>
                  <span className="shrink-0 text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {act.created_at.slice(0, 10)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{act.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
