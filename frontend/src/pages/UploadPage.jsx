import React, { useEffect, useState } from 'react';
import { UploadCloud, FileSpreadsheet, Download, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, Skeleton } from '../components/UI';

export default function UploadPage() {
  const [file, setFile]           = useState(null);
  const [targetType, setTarget]   = useState('students');
  const [replaceDemo, setReplace] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState('');
  const [history, setHistory]     = useState([]);
  const [dragging, setDragging]   = useState(false);

  const loadHistory = async () => {
    try { setHistory(await api.getUploadHistory()); } catch {}
  };

  useEffect(() => { loadHistory(); }, []);

  const handleDrop = (e) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please select a CSV or Excel file first.'); return; }
    setUploading(true); setError(''); setResult(null);
    try {
      const res = await api.uploadDataset(file, targetType, replaceDemo);
      setResult(res); await loadHistory();
    } catch (e) { setError(e.message); }
    finally { setUploading(false); }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid lg:grid-cols-12 gap-6">

        {/* Upload Form */}
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-5">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">Upload Student or Historical Dataset</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supports <code>.csv</code> and <code>.xlsx</code>. Validates required columns, rejects invalid rows, and applies median imputation for missing cells.
            </p>
          </div>

          <ErrorBanner error={error} />

          <form onSubmit={handleUpload} className="space-y-5">
            {/* Target type selector */}
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { id: 'students', title: 'Current Student Roster', desc: 'Updates dashboard, analytics & study plans' },
                { id: 'historical', title: 'Historical ML Cohort', desc: 'Retrains Scikit-learn on labeled past outcomes' },
              ].map((t) => (
                <button key={t.id} type="button" onClick={() => setTarget(t.id)}
                  className={`p-4 rounded-xl border text-left transition-all duration-150 ${
                    targetType === t.id
                      ? 'border-violet-600 bg-violet-600/8 ring-1 ring-violet-500/30'
                      : 'border-slate-200 dark:border-navy-700 hover:border-slate-300 dark:hover:border-navy-600'
                  }`}>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>

            {/* Drop zone */}
            <label
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-all duration-150
                ${dragging
                  ? 'border-violet-500 bg-violet-600/8 scale-[1.01]'
                  : file
                    ? 'border-emerald-400 bg-emerald-500/5'
                    : 'border-slate-300 dark:border-navy-600 hover:border-violet-400 bg-slate-50/60 dark:bg-navy-800/30'}`}>
              <UploadCloud className={`w-10 h-10 mb-3 transition-colors ${file ? 'text-emerald-500' : 'text-violet-400'}`} />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {file ? file.name : dragging ? 'Drop it!' : 'Click or drag & drop a file here'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {file ? `${(file.size / 1024).toFixed(1)} KB selected` : 'CSV or Excel (.xlsx) · Max 10 MB recommended'}
              </p>
              {file && (
                <button type="button" onClick={(e) => { e.preventDefault(); setFile(null); }}
                  className="mt-2 text-xs text-rose-500 hover:underline">Remove file</button>
              )}
              <input type="file" accept=".csv,.xlsx,.xls" className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={replaceDemo} onChange={e => setReplace(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
              <span>Replace built-in demonstration records with my uploaded dataset</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-navy-800">
              <div className="flex items-center gap-4">
                <a href={api.getTemplateUrl('students')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
                  <Download className="w-3.5 h-3.5" /> Student Template
                </a>
                <a href={api.getTemplateUrl('historical')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
                  <Download className="w-3.5 h-3.5" /> Historical ML Template
                </a>
              </div>
              <button type="submit" disabled={uploading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm disabled:opacity-60 transition-colors">
                <UploadCloud className="w-4 h-4" />
                {uploading ? 'Validating & Importing…' : 'Validate & Import'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Panel */}
        <div className="lg:col-span-5 space-y-5">
          {/* Schema guide */}
          <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
            <h3 className="font-bold text-sm flex items-center gap-2 mb-3">
              <FileSpreadsheet className="w-4 h-4 text-violet-600" /> Required Columns
            </h3>
            <div className="text-xs leading-relaxed space-y-2.5">
              {targetType === 'students' ? (
                <>
                  <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
                    <p className="font-semibold text-rose-700 dark:text-rose-300 mb-1">Required</p>
                    <p className="text-slate-600 dark:text-slate-300 font-mono">name, math_score, science_score, english_score, cs_score, history_score</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60">
                    <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Optional (median-imputed if missing)</p>
                    <p className="text-slate-500 dark:text-slate-400 font-mono">student_code, department, semester, attendance, study_hours, assignments_completed, previous_score, lms_logins</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
                    <p className="font-semibold text-rose-700 dark:text-rose-300 mb-1">Required</p>
                    <p className="text-slate-600 dark:text-slate-300 font-mono">attendance, study_hours, assignments_completed, previous_score, final_score</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60">
                    <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Optional</p>
                    <p className="text-slate-500 dark:text-slate-400 font-mono">cohort_term, lms_logins</p>
                  </div>
                </>
              )}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-violet-600/8 border border-violet-500/20">
                <Info className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
                <p className="text-violet-700 dark:text-violet-300">
                  <code>final_score</code> is used only for ML training (historical), never as an ML input feature for predictions.
                </p>
              </div>
            </div>
          </div>

          {/* Upload history */}
          <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card">
            <h3 className="font-bold text-sm mb-3">Recent Upload Batches</h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No uploads yet. Try the Student Template above.</p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-100 dark:border-navy-800">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{h.filename}</span>
                      <span className="text-[11px] font-bold uppercase text-violet-600 dark:text-violet-400 shrink-0 ml-2">{h.target_type}</span>
                    </div>
                    <div className="flex gap-3 mt-1 text-[11px] text-slate-500">
                      <span>✓ {h.valid_rows} valid</span>
                      <span>~ {h.imputed_cells} imputed</span>
                      {h.rejected_rows > 0 && <span className="text-rose-500">✗ {h.rejected_rows} rejected</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upload Result Preview */}
      {result && (
        <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-6 shadow-card space-y-4 animate-scale-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <div>
                <h3 className="font-bold text-[15px] text-slate-900 dark:text-white">Import Complete: {result.filename}</h3>
                {result.summary.retrained_model_mode && (
                  <p className="text-xs text-violet-600 dark:text-violet-400 mt-0.5">ML model retrained → {result.summary.retrained_model_mode}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                [`${result.summary.total_rows} rows`, 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300'],
                [`${result.summary.valid_rows} imported`, 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'],
                [`${result.summary.imputed_cells} imputed`, 'bg-amber-500/15 text-amber-700 dark:text-amber-300'],
                result.summary.rejected_rows > 0 && [`${result.summary.rejected_rows} rejected`, 'bg-rose-500/15 text-rose-700 dark:text-rose-300'],
              ].filter(Boolean).map(([label, cls]) => (
                <span key={label} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${cls}`}>{label}</span>
              ))}
            </div>
          </div>

          {result.summary.errors?.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>{result.summary.errors.join(' ')}</div>
            </div>
          )}

          {result.preview?.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-navy-800">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-navy-800/60">
                  <tr>
                    {Object.keys(result.preview[0]).map((col) => (
                      <th key={col} className="px-3 py-2 text-left font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {result.preview.slice(0, 15).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-navy-800/30">
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">{String(val)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
