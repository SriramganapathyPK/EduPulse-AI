import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/* ─── Skeleton ─────────────────────────────────────────────── */
export function Skeleton({ className = '' }) {
  return (
    <div className={`skeleton rounded-xl ${className}`} aria-hidden="true" />
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 6 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}

export function ChartSkeleton({ height = 'h-72' }) {
  return (
    <div className={`${height} flex items-end gap-2 px-4 pb-4 pt-2`}>
      {[65, 80, 55, 90, 70, 85, 60, 75].map((h, i) => (
        <div key={i} className="flex-1 skeleton rounded-t-lg" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

/* ─── Risk Badge ────────────────────────────────────────────── */
export function RiskBadge({ level }) {
  const map = {
    High: { ring: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25', dot: 'bg-rose-500' },
    Medium: { ring: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25', dot: 'bg-amber-500' },
    Low: { ring: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25', dot: 'bg-emerald-500' },
  };
  const s = map[level] || map.Low;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${s.ring}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {level} Risk
    </span>
  );
}

/* ─── Grade Badge ───────────────────────────────────────────── */
export function GradeBadge({ grade }) {
  const colorMap = {
    'A+': 'bg-violet-600/15 text-violet-700 dark:text-violet-300',
    'A': 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
    'B': 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
    'C': 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
    'D': 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
    'F': 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold ${colorMap[grade] || colorMap['C']}`}>
      {grade}
    </span>
  );
}

/* ─── Stat Card ─────────────────────────────────────────────── */
export function StatCard({ title, value, subtitle, icon: Icon, accent = 'violet', trend, trendLabel }) {
  const accents = {
    violet: { icon: 'bg-violet-600/12 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400', bar: 'bg-violet-600' },
    emerald: { icon: 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400', bar: 'bg-emerald-500' },
    rose: { icon: 'bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400', bar: 'bg-rose-500' },
    amber: { icon: 'bg-amber-500/12 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400', bar: 'bg-amber-500' },
    blue: { icon: 'bg-blue-500/12 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400', bar: 'bg-blue-500' },
    navy: { icon: 'bg-slate-200/60 text-slate-700 dark:bg-slate-700/40 dark:text-slate-300', bar: 'bg-slate-500' },
  };
  const a = accents[accent] || accents.violet;

  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-rose-500' : 'text-slate-400';

  return (
    <div className="group bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card card-hover animate-fade-up">
      {/* Top bar accent */}
      <div className={`h-0.5 w-8 rounded-full ${a.bar} mb-4 transition-all duration-300 group-hover:w-full`} />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 truncate">{title}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>}
          {trendLabel && (
            <div className={`flex items-center gap-1 text-xs font-medium mt-1.5 ${trendColor}`}>
              <TrendIcon className="w-3 h-3" />
              <span>{trendLabel}</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={`shrink-0 p-3 rounded-xl ${a.icon} transition-transform duration-200 group-hover:scale-110`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Section Header ────────────────────────────────────────── */
export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-5">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ─── Empty State ───────────────────────────────────────────── */
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-slate-400 dark:text-slate-500" />
        </div>
      )}
      <p className="font-semibold text-slate-700 dark:text-slate-200">{title}</p>
      {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ─── Loading State ─────────────────────────────────────────── */
export function LoadingState({ message = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-4 border-violet-200 dark:border-violet-900" />
        <div className="absolute inset-0 rounded-full border-4 border-t-violet-600 animate-spin" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}

/* ─── Error Banner ──────────────────────────────────────────── */
export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl p-4 flex items-center justify-between gap-4 animate-scale-in">
      <div className="flex items-start gap-2.5">
        <span className="text-rose-500 mt-0.5">⚠</span>
        <p className="text-sm font-medium leading-snug">{error}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="shrink-0 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}

/* ─── Tooltip chart style object (shared) ───────────────────── */
export const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0A1228',
  borderColor: '#1A2744',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '12px',
  boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
  padding: '10px 14px',
};

export const CHART_COLORS = {
  violet: '#7C3AED',
  indigo: '#6366F1',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#F43F5E',
  blue: '#0EA5E9',
  teal: '#14B8A6',
};
