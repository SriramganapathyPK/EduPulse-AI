import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Sun, Moon, KeyRound, CheckCircle2, Sliders } from 'lucide-react';
import { api } from '../api';
import { LoadingState, ErrorBanner } from '../components/UI';

export default function SettingsPage({ darkMode, onToggleDarkMode, onSettingsChanged }) {
  const [form, setForm] = useState({
    institution_name: '',
    academic_term: '',
    at_risk_marks_threshold: 60,
    at_risk_attendance_threshold: 75,
    gemini_api_key: '',
    openai_api_key: '',
  });
  const [meta, setMeta]       = useState({ llm_configured: false, chat_provider: '', has_gemini_key: false, has_openai_key: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError]     = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const s = await api.getSettings();
      setForm({
        institution_name: s.institution_name,
        academic_term: s.academic_term,
        at_risk_marks_threshold: s.at_risk_marks_threshold,
        at_risk_attendance_threshold: s.at_risk_attendance_threshold,
        gemini_api_key: '',
        openai_api_key: '',
      });
      setMeta({
        llm_configured: s.llm_configured,
        chat_provider: s.chat_provider,
        has_gemini_key: s.has_gemini_key,
        has_openai_key: s.has_openai_key,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true); setMessage(''); setError('');
    try {
      const payload = {
        institution_name: form.institution_name,
        academic_term: form.academic_term,
        at_risk_marks_threshold: Number(form.at_risk_marks_threshold),
        at_risk_attendance_threshold: Number(form.at_risk_attendance_threshold),
      };
      if (form.gemini_api_key.trim()) payload.gemini_api_key = form.gemini_api_key.trim();
      if (form.openai_api_key.trim()) payload.openai_api_key = form.openai_api_key.trim();

      const updated = await api.updateSettings(payload);
      setMeta({
        llm_configured: updated.llm_configured,
        chat_provider: updated.chat_provider,
        has_gemini_key: updated.has_gemini_key,
        has_openai_key: updated.has_openai_key,
      });
      setForm((prev) => ({ ...prev, gemini_api_key: '', openai_api_key: '' }));
      setMessage('Settings saved and student risk levels recalculated.');
      onSettingsChanged?.(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset SQLite database back to the 18 demonstration student profiles and 240 historical records?')) return;
    setResetting(true); setError(''); setMessage('');
    try {
      await api.resetDemoData();
      await load();
      setMessage('Demo data & ML models restored.');
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  };

  if (loading) return <LoadingState message="Loading workspace settings…" />;

  return (
    <div className="max-w-3xl space-y-5 animate-fade-up">
      <ErrorBanner error={error} />
      {message && (
        <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-sm font-medium flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}

      {/* Theme Card */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card flex items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-[15px] text-slate-900 dark:text-white">Appearance &amp; Theme</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between crisp white daylight mode and deep navy dark mode
          </p>
        </div>
        <button onClick={onToggleDarkMode}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-navy-700 text-xs font-semibold hover:border-violet-500 transition-colors">
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-navy-700" />}
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>

      {/* Policy & LLM Settings */}
      <form onSubmit={handleSave}
        className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-5">
        <div>
          <h2 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600" /> Academic Thresholds &amp; Institution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Saving recalculates High / Medium / Low risk flags for every student in SQLite
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Institution Name</label>
            <input value={form.institution_name} onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Active Academic Term</label>
            <input value={form.academic_term} onChange={(e) => setForm({ ...form, academic_term: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">At-Risk Minimum Marks (%)</label>
            <input type="number" min="20" max="90" value={form.at_risk_marks_threshold}
              onChange={(e) => setForm({ ...form, at_risk_marks_threshold: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">At-Risk Minimum Attendance (%)</label>
            <input type="number" min="30" max="95" value={form.at_risk_attendance_threshold}
              onChange={(e) => setForm({ ...form, at_risk_attendance_threshold: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-navy-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm flex items-center gap-2 text-slate-900 dark:text-white">
              <KeyRound className="w-4 h-4 text-violet-600" /> Optional Chatbot LLM Configuration
            </h3>
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
              Active: {meta.chat_provider}
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Leave blank to use the built-in Rule-Based Demonstration Assistant, or supply a Gemini/OpenAI key (or set <code>GEMINI_API_KEY</code> / <code>OPENAI_API_KEY</code> env vars).
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Gemini API Key {meta.has_gemini_key ? '(Configured)' : '(Optional)'}
              </label>
              <input type="password" value={form.gemini_api_key}
                onChange={(e) => setForm({ ...form, gemini_api_key: e.target.value })} placeholder="AIza…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                OpenAI API Key {meta.has_openai_key ? '(Configured)' : '(Optional)'}
              </label>
              <input type="password" value={form.openai_api_key}
                onChange={(e) => setForm({ ...form, openai_api_key: e.target.value })} placeholder="sk-…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-navy-800">
          <button type="button" onClick={handleReset} disabled={resetting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10 transition-colors">
            <RotateCcw className="w-4 h-4" /> {resetting ? 'Resetting…' : 'Reset Demo Dataset'}
          </button>

          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm disabled:opacity-60 transition-colors">
            <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
