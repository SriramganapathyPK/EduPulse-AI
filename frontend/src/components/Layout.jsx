import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Users, UploadCloud, BarChart3,
  BrainCircuit, Sparkles, MessageSquareCode, FileDown,
  Settings, GraduationCap, ChevronLeft, ChevronRight,
  Sun, Moon, Bell, Search, ChevronDown, Menu, X,
  TrendingUp, AlertTriangle,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard',       label: 'Dashboard',         icon: LayoutDashboard,    group: 'main' },
  { id: 'students',        label: 'Students',           icon: Users,              group: 'main' },
  { id: 'upload',          label: 'Data Upload',        icon: UploadCloud,        group: 'main' },
  { id: 'analytics',       label: 'Analytics',          icon: BarChart3,          group: 'insights' },
  { id: 'ml',              label: 'ML Predictor',       icon: BrainCircuit,       group: 'insights' },
  { id: 'recommendations', label: 'Study Plans',        icon: Sparkles,           group: 'insights' },
  { id: 'chatbot',         label: 'AI Assistant',       icon: MessageSquareCode,  group: 'tools' },
  { id: 'reports',         label: 'Reports',            icon: FileDown,           group: 'tools' },
  { id: 'settings',        label: 'Settings',           icon: Settings,           group: 'tools' },
];

const GROUPS = {
  main:     'Platform',
  insights: 'Intelligence',
  tools:    'Tools',
};

const NOTIFICATION_COUNT = 2;

export default function Layout({
  activeTab, onTabChange, onBackToLanding,
  darkMode, onToggleDarkMode, institutionName,
  backendStatus, children,
}) {
  const [collapsed, setCollapsed]       = useState(false);
  const [mobileOpen, setMobileOpen]     = useState(false);
  const [notifOpen, setNotifOpen]       = useState(false);
  const [profileOpen, setProfileOpen]   = useState(false);
  const [searchQuery, setSearchQuery]   = useState('');

  /* close dropdowns on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest('[data-dropdown]')) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  const handleNav = (id) => { onTabChange(id); setMobileOpen(false); };

  const currentItem = NAV_ITEMS.find((i) => i.id === activeTab);
  const CurrentIcon = currentItem?.icon;

  /* group nav items */
  const grouped = Object.entries(GROUPS).map(([key, label]) => ({
    label,
    items: NAV_ITEMS.filter((i) => i.group === key),
  }));

  /* filter by search */
  const filtered = searchQuery.trim()
    ? NAV_ITEMS.filter((i) => i.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : null;

  const NavItem = ({ item }) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        onClick={() => handleNav(item.id)}
        title={collapsed ? item.label : undefined}
        className={`w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-150 group
          ${collapsed ? 'justify-center px-0 py-3' : 'px-3.5 py-2.5'}
          ${active
            ? 'bg-violet-600 text-white shadow-violet-sm nav-active-glow'
            : 'text-slate-400 hover:bg-navy-800 hover:text-slate-100'
          }`}
      >
        <Icon className={`shrink-0 transition-transform duration-150 group-hover:scale-110
          ${collapsed ? 'w-5 h-5' : 'w-4 h-4'}
          ${active ? 'text-white' : 'text-slate-500 group-hover:text-slate-200'}`}
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
        {!collapsed && active && (
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/70" />
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100">

      {/* ── Mobile Overlay ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)} />
      )}

      {/* ══ SIDEBAR ══════════════════════════════════════════════ */}
      <aside className={`no-print fixed lg:static inset-y-0 left-0 z-50 flex flex-col
        bg-navy-900 border-r border-navy-800 sidebar-transition overflow-hidden
        ${collapsed ? 'w-[72px]' : 'w-[260px]'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className={`h-16 flex items-center border-b border-navy-800 shrink-0
          ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
          <button onClick={onBackToLanding}
            className="flex items-center gap-2.5 group min-w-0">
            <div className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700
              flex items-center justify-center shadow-violet-sm group-hover:shadow-violet transition-shadow">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-extrabold text-[15px] tracking-tight text-white block leading-tight">
                  EduPulse <span className="text-violet-400">AI</span>
                </span>
                <span className="text-[10px] text-slate-500 truncate block max-w-[150px]">
                  {institutionName || 'Academic Suite'}
                </span>
              </div>
            )}
          </button>

          {!collapsed && (
            <button onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search (expanded only) */}
        {!collapsed && (
          <div className="px-3 pt-3 pb-1 shrink-0">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search navigation…"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-navy-800 border border-navy-700
                  text-xs text-slate-300 placeholder-slate-500 focus:outline-none
                  focus:border-violet-500 transition-colors"
              />
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2 overflow-x-hidden">
          {filtered ? (
            filtered.length > 0
              ? filtered.map((item) => <NavItem key={item.id} item={item} />)
              : <p className="text-xs text-slate-500 text-center py-4">No results</p>
          ) : (
            grouped.map(({ label, items }) => (
              <div key={label} className="mb-1">
                {!collapsed && (
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-600 px-3.5 pt-3 pb-1.5">
                    {label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => <NavItem key={item.id} item={item} />)}
                </div>
              </div>
            ))
          )}
        </nav>

        {/* Collapse toggle + status */}
        <div className={`shrink-0 border-t border-navy-800 ${collapsed ? 'p-2' : 'p-3'}`}>
          {!collapsed && (
            <div className="flex items-center justify-between text-[11px] px-1.5 mb-2">
              <span className="text-slate-500">API Status</span>
              <span className={`flex items-center gap-1 font-semibold
                ${backendStatus === 'ok' ? 'text-emerald-400' : 'text-amber-400'}`}>
                <span className={`w-1.5 h-1.5 rounded-full inline-block
                  ${backendStatus === 'ok' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}/>
                {backendStatus === 'ok' ? 'Live' : 'Connecting…'}
              </span>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl
              bg-navy-800 hover:bg-navy-700 text-xs font-medium text-slate-400
              hover:text-slate-200 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed
              ? <ChevronRight className="w-4 h-4" />
              : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* ══ MAIN AREA ════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── TOP HEADER ── */}
        <header className="no-print h-16 shrink-0 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm
          border-b border-slate-200/80 dark:border-navy-800 px-4 sm:px-6
          flex items-center justify-between gap-4 sticky top-0 z-30">

          {/* Left: hamburger + breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-navy-700
                text-slate-600 dark:text-slate-300 hover:border-violet-500 transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Page title with icon */}
            <div className="flex items-center gap-2 min-w-0">
              {CurrentIcon && (
                <div className="p-1.5 rounded-lg bg-violet-600/10 text-violet-600 dark:text-violet-400">
                  <CurrentIcon className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-[15px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {currentItem?.label || 'Dashboard'}
                </h1>
                <p className="text-[11px] text-slate-400 hidden sm:block leading-tight">
                  EduPulse AI · Academic Intelligence
                </p>
              </div>
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Upload CTA */}
            <button
              onClick={() => onTabChange('upload')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl
                bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold
                shadow-violet-sm transition-all duration-150"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Import Data</span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-xl border border-slate-200 dark:border-navy-700
                bg-white dark:bg-navy-800 text-slate-600 dark:text-slate-300
                hover:border-violet-500 transition-colors"
              title="Toggle theme"
            >
              {darkMode
                ? <Sun className="w-4 h-4 text-amber-400" />
                : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative" data-dropdown>
              <button
                onClick={() => { setNotifOpen((n) => !n); setProfileOpen(false); }}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-navy-700
                  bg-white dark:bg-navy-800 text-slate-600 dark:text-slate-300
                  hover:border-violet-500 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {NOTIFICATION_COUNT > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500
                    text-white text-[9px] font-bold flex items-center justify-center">
                    {NOTIFICATION_COUNT}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-navy-900
                  border border-slate-200 dark:border-navy-700 rounded-2xl shadow-card-lg
                  z-50 animate-scale-in overflow-hidden">
                  <div className="p-4 border-b border-slate-100 dark:border-navy-800">
                    <h3 className="font-bold text-sm">Notifications</h3>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-navy-800">
                    <div className="p-3.5 flex gap-3 hover:bg-slate-50 dark:hover:bg-navy-800/60">
                      <div className="p-2 rounded-xl bg-rose-500/15 text-rose-500 shrink-0">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">4 High-Risk Students</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Below 60% marks threshold — action needed</p>
                      </div>
                    </div>
                    <div className="p-3.5 flex gap-3 hover:bg-slate-50 dark:hover:bg-navy-800/60">
                      <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">ML Model Ready</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Random Forest trained — 97.9% accuracy</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => { onTabChange('dashboard'); setNotifOpen(false); }}
                    className="w-full p-3 text-xs font-semibold text-violet-600 dark:text-violet-400
                      hover:bg-slate-50 dark:hover:bg-navy-800/60 transition-colors">
                    View all activity →
                  </button>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative" data-dropdown>
              <button
                onClick={() => { setProfileOpen((p) => !p); setNotifOpen(false); }}
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl
                  border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800
                  hover:border-violet-500 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600
                  flex items-center justify-center text-white text-xs font-bold">
                  EP
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 hidden sm:block">
                  Admin
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-navy-900
                  border border-slate-200 dark:border-navy-700 rounded-2xl shadow-card-lg
                  z-50 animate-scale-in overflow-hidden">
                  <div className="p-4 border-b border-slate-100 dark:border-navy-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Academic Admin</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">admin@edupulse.edu</p>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => { onTabChange('settings'); setProfileOpen(false); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium
                        text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800">
                      ⚙ Settings
                    </button>
                    <button
                      onClick={() => { onBackToLanding(); setProfileOpen(false); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium
                        text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800">
                      ← Back to Landing
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── PAGE CONTENT ── */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
