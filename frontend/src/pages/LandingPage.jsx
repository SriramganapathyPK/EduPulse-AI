import React, { useState } from 'react';
import {
  GraduationCap, ArrowRight, BrainCircuit, BarChart3, UploadCloud,
  Sparkles, MessageSquareCode, FileDown, ShieldCheck, Sun, Moon,
  CheckCircle2, Users, TrendingUp, Zap, Globe, Star,
} from 'lucide-react';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Real-Time Analytics Dashboard',
    desc: 'Live KPIs, subject benchmarks, grade distributions and risk alerts computed directly from SQLite.',
    color: 'from-violet-500 to-indigo-500',
  },
  {
    icon: BrainCircuit,
    title: 'Leakage-Free ML Engine',
    desc: 'Scikit-learn Random Forest models predict scores and risk using only behavioral features — zero data leakage.',
    color: 'from-indigo-500 to-blue-500',
  },
  {
    icon: UploadCloud,
    title: 'Smart Data Ingestion',
    desc: 'Upload CSV or Excel rosters with schema validation, median imputation, and instant data previews.',
    color: 'from-blue-500 to-teal-500',
  },
  {
    icon: Sparkles,
    title: 'Personalized Study Plans',
    desc: 'Identify weak subjects from actual marks and generate tailored 7-day schedules per student.',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    icon: MessageSquareCode,
    title: 'Academic Chatbot Advisor',
    desc: 'Rule-based assistant grounded in live SQLite data — upgrades to Gemini or OpenAI when configured.',
    color: 'from-amber-500 to-orange-500',
  },
  {
    icon: FileDown,
    title: 'One-Click Reports',
    desc: 'Download faculty cohort CSVs or individual student reports with ML forecasts and study plans.',
    color: 'from-rose-500 to-pink-500',
  },
];

const STATS = [
  { label: 'Demo Students', value: '54', icon: Users },
  { label: 'ML Accuracy', value: '97.9%', icon: TrendingUp },
  { label: 'API Endpoints', value: '15+', icon: Zap },
  { label: 'Stack Layers', value: '6', icon: Globe },
];

export default function LandingPage({ onGetStarted, darkMode, onToggleDarkMode }) {
  const [hoveredFeature, setHoveredFeature] = useState(null);

  return (
    <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">

      {/* ── NAVBAR ── */}
      <header className="border-b border-slate-200/60 dark:border-navy-800/60 bg-white/80 dark:bg-navy-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center shadow-violet-sm">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-[17px] tracking-tight block leading-tight">
                EduPulse <span className="text-violet-600 dark:text-violet-400">AI</span>
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-500 leading-none">
                Academic Intelligence
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6">
            {[
              ['Features', 'dashboard'],
              ['Analytics', 'analytics'],
              ['ML Engine', 'ml'],
              ['Reports', 'reports'],
            ].map(([label, tab]) => (
              <button key={label} onClick={() => onGetStarted(tab)}
                className="text-sm text-slate-600 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 font-medium transition-colors">
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button onClick={onToggleDarkMode}
              className="p-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 hover:border-violet-500 transition-colors">
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
            <button onClick={() => onGetStarted('dashboard')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm transition-all">
              Launch Platform <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800 overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -right-32 w-[600px] h-[600px] rounded-full bg-violet-600/15 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-px bg-gradient-to-r from-transparent via-violet-500/20 to-transparent" />
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px'}} />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28 lg:py-32 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 items-center">

            {/* Left content */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full
                bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold animate-fade-up">
                <ShieldCheck className="w-3.5 h-3.5 text-violet-400" />
                Leakage-Free Scikit-Learn · SQLite Persistent Storage · React + FastAPI
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white animate-fade-up anim-delay-100">
                Predict Student{' '}
                <span className="relative">
                  <span className="gradient-text">Performance.</span>
                  <span className="absolute -bottom-1 left-0 right-0 h-px bg-gradient-to-r from-violet-500 to-indigo-400 opacity-50" />
                </span>
                <br />
                Personalize Every Path.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl animate-fade-up anim-delay-200">
                EduPulse AI unites cohort analytics, early-warning machine learning, automated CSV/Excel
                ingestion, personalized weekly study plans, and an AI academic advisor in one clean workspace.
              </p>

              <div className="flex flex-wrap gap-3 animate-fade-up anim-delay-300">
                <button onClick={() => onGetStarted('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl
                    bg-violet-600 hover:bg-violet-500 text-white font-semibold
                    shadow-violet transition-all duration-200 hover:scale-[1.02]">
                  Get Started Now <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => onGetStarted('ml')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl
                    bg-white/8 hover:bg-white/14 border border-white/12 text-white font-semibold
                    backdrop-blur-sm transition-all duration-200">
                  Explore ML Predictor
                </button>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-5 pt-2 animate-fade-up anim-delay-400">
                {[
                  'No Data Leakage',
                  '54 Demo Profiles',
                  'CSV & Excel Validation',
                  'Downloadable Reports',
                ].map((badge) => (
                  <span key={badge} className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {badge}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: live preview card */}
            <div className="lg:col-span-5 animate-fade-up anim-delay-200">
              <div className="relative">
                {/* Glow behind card */}
                <div className="absolute -inset-4 bg-violet-500/10 rounded-3xl blur-xl" />
                <div className="relative bg-navy-950/80 border border-navy-700/60 rounded-2.5xl p-6 backdrop-blur-sm shadow-card-lg space-y-5">
                  <div className="flex items-center justify-between border-b border-navy-800 pb-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Live Cohort Pulse</p>
                      <p className="text-base font-bold text-white mt-0.5">Academic Readiness Board</p>
                    </div>
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {STATS.map(({ label, value, icon: Icon }) => (
                      <div key={label} className="p-3.5 rounded-xl bg-navy-900/80 border border-navy-800 group hover:border-violet-500/40 transition-colors">
                        <div className="flex items-center gap-2 mb-1.5">
                          <Icon className="w-3.5 h-3.5 text-violet-400" />
                          <p className="text-[10px] text-slate-500 font-medium">{label}</p>
                        </div>
                        <p className="text-xl font-extrabold text-white">{value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Feature bars */}
                  <div className="space-y-3">
                    {[
                      { label: 'Attendance Signal Strength', pct: 82, color: 'from-violet-500 to-indigo-400' },
                      { label: 'Prior Score Correlation', pct: 76, color: 'from-emerald-500 to-teal-400' },
                      { label: 'Assignment Completion', pct: 68, color: 'from-amber-500 to-orange-400' },
                    ].map(({ label, pct, color }) => (
                      <div key={label}>
                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                          <span>{label}</span><span className="font-semibold text-slate-200">{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-navy-800 overflow-hidden">
                          <div className={`h-full bg-gradient-to-r ${color} rounded-full`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button onClick={() => onGetStarted('dashboard')}
                    className="w-full py-2.5 rounded-xl bg-violet-600/15 hover:bg-violet-600/25
                      border border-violet-500/30 text-violet-200 text-xs font-semibold transition-colors">
                    Open Interactive Workspace →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ── */}
      <section className="border-y border-slate-200 dark:border-navy-800 bg-slate-50 dark:bg-navy-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:divide-x divide-slate-200 dark:divide-navy-700">
            {[
              { n: '10', label: 'Distinct Feature Pages' },
              { n: '15+', label: 'REST API Endpoints' },
              { n: '240', label: 'Historical ML Records' },
              { n: '5', label: 'Core Subjects Tracked' },
            ].map(({ n, label }) => (
              <div key={label} className="text-center md:px-6 first:pl-0 last:pr-0">
                <p className="text-3xl font-extrabold gradient-text">{n}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-2">
            Complete MVP Feature Set
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
            Everything Faculty &amp; Advisors Need
          </h2>
          <p className="mt-3 text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
            Built with React, Vite, Tailwind, Recharts, FastAPI, Scikit-learn, Pandas, and SQLite.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            const isHovered = hoveredFeature === idx;
            return (
              <div
                key={feat.title}
                onMouseEnter={() => setHoveredFeature(idx)}
                onMouseLeave={() => setHoveredFeature(null)}
                className="relative bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800
                  rounded-2xl p-6 shadow-card card-hover cursor-default overflow-hidden group"
              >
                {/* gradient accent top-left */}
                <div className={`absolute -top-10 -left-10 w-32 h-32 rounded-full bg-gradient-to-br ${feat.color}
                  opacity-0 group-hover:opacity-10 transition-opacity duration-300 blur-2xl`} />

                <div className={`w-11 h-11 rounded-xl mb-4 flex items-center justify-center
                  bg-gradient-to-br ${feat.color} shadow-sm`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-[15px] text-slate-900 dark:text-white leading-tight">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{feat.desc}</p>

                <button onClick={() => onGetStarted('dashboard')}
                  className="mt-4 text-xs font-semibold text-violet-600 dark:text-violet-400
                    inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Explore <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="relative bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900
          rounded-3xl overflow-hidden border border-navy-700 shadow-card-lg p-10 sm:p-14 text-center">
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-5">
            <div className="flex justify-center">
              <span className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/20 text-violet-200 text-xs font-semibold">
                <Star className="w-3.5 h-3.5 text-violet-400" /> Ready to explore?
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Your Academic Intelligence <span className="gradient-text">Platform Is Live</span>
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
              54 demo student profiles, 240 historical ML records, and all 10 feature pages
              are ready and waiting. No setup required.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button onClick={() => onGetStarted('dashboard')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl
                  bg-violet-600 hover:bg-violet-500 text-white font-semibold
                  shadow-violet transition-all duration-200 hover:scale-[1.02]">
                Launch Dashboard <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => onGetStarted('upload')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl
                  bg-white/8 hover:bg-white/14 border border-white/12 text-white font-semibold transition-all">
                Upload Your Data
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
