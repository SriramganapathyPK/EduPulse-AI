import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Info, SlidersHorizontal, BrainCircuit } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts';
import { api } from '../api';
import { RiskBadge, LoadingState, ErrorBanner, ChartSkeleton, CHART_TOOLTIP_STYLE, CHART_COLORS } from '../components/UI';

const IMP_COLORS = ['#7C3AED', '#6366F1', '#0EA5E9', '#10B981', '#F59E0B'];

export default function MLPredictorPage() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [error, setError]     = useState('');
  const [simInput, setSimInput] = useState({ attendance: 72, study_hours: 8, assignments_completed: 68, previous_score: 65, lms_logins: 4 });
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try { setData(await api.getMlStatus()); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleTrain = async () => {
    setTraining(true); setError('');
    try { setData(await api.trainMlModel()); }
    catch (e) { setError(e.message); }
    finally { setTraining(false); }
  };

  const handleSimulate = async (e) => {
    e.preventDefault(); setSimLoading(true);
    try { setSimResult(await api.predictMl({ attendance: +simInput.attendance, study_hours: +simInput.study_hours, assignments_completed: +simInput.assignments_completed, previous_score: +simInput.previous_score, lms_logins: +simInput.lms_logins })); }
    catch (e) { setError(e.message); }
    finally { setSimLoading(false); }
  };

  if (loading) return <LoadingState message="Loading ML model and cohort predictions…" />;
  if (error) return <ErrorBanner error={error} onRetry={load} />;
  if (!data) return null;

  const { model, student_predictions } = data;
  const m = model.metrics;
  const cm = m.confusion_matrix || [[0,0],[0,0]];
  const impData = model.feature_importances.map((f, i) => ({ ...f, fill: IMP_COLORS[i % IMP_COLORS.length] }));

  return (
    <div className="space-y-5 animate-fade-up">

      {/* Dataset Banner */}
      <div className={`rounded-2xl p-5 border flex flex-col md:flex-row md:items-center md:justify-between gap-4
        ${model.is_demo_dataset
          ? 'bg-amber-500/8 border-amber-500/25'
          : 'bg-emerald-500/8 border-emerald-500/25'}`}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className={`w-5 h-5 ${model.is_demo_dataset ? 'text-amber-500' : 'text-emerald-500'}`} />
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">
              Training Mode: {model.dataset_mode}
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {model.is_demo_dataset
              ? 'Using built-in synthetic cohort records for demonstration. Upload a labeled Historical ML Cohort CSV to train on your institutional data.'
              : 'Trained on custom uploaded historical records.'}{' '}
            <span className="font-semibold">Leakage Guard Active:</span> Subject marks and <code>average_marks</code> are strictly excluded from ML inputs.
          </p>
          {model.evaluation_warning && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300 pt-1">
              ⚠ {model.evaluation_warning}
            </p>
          )}
        </div>
        <button onClick={handleTrain} disabled={training}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700
            text-white text-xs font-semibold shadow-violet-sm disabled:opacity-60 transition-colors">
          <RefreshCw className={`w-4 h-4 ${training ? 'animate-spin' : ''}`} />
          {training ? 'Retraining…' : 'Retrain Model'}
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ['Accuracy', `${m.accuracy}%`, `CV ${m.cv_accuracy}%`],
          ['Precision', `${m.precision}%`, 'At-risk class'],
          ['Recall', `${m.recall}%`, 'Risk caught'],
          ['F1 Score', `${m.f1_score}%`, 'Harmonic mean'],
          ['ROC-AUC', m.roc_auc !== null ? `${m.roc_auc}%` : '–', `n=${model.test_size}`],
          ['R² / MAE', `${m.r2_score}`, `±${m.mae} pts`],
        ].map(([label, val, sub]) => (
          <div key={label} className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-xl p-4 shadow-card text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{val}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Feature Importance + Simulator */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card space-y-4">
          <div>
            <h3 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-violet-600" /> Feature Importance (Non-Leaking Inputs)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Combined weight from regressor &amp; classifier — higher = more predictive</p>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impData} layout="vertical" margin={{ top: 5, right: 24, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={148} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="importance" name="Importance (%)" radius={[0,6,6,0]} maxBarSize={22}>
                  {impData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-navy-800">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60">
              <p className="text-xs font-bold mb-2.5 text-slate-700 dark:text-slate-200">Test Confusion Matrix (n={model.test_size})</p>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                {[['True Safe (TN)', cm[0][0], 'emerald'],['False Alert (FP)', cm[0][1], 'amber'],
                  ['Missed Risk (FN)', cm[1][0], 'rose'],['Caught Risk (TP)', cm[1][1], 'violet']].map(([lbl, val, c]) => (
                  <div key={lbl} className={`p-2.5 rounded-lg bg-${c}-500/12 text-${c}-700 dark:text-${c}-300`}>
                    <span className="block font-extrabold text-lg">{val}</span>
                    <span className="text-[10px]">{lbl}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 text-xs space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Info className="w-3.5 h-3.5 text-violet-500" /> Top Factor Explanation
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>{model.feature_importances[0]?.label}</strong> ({model.feature_importances[0]?.importance}%): {model.feature_importances[0]?.description}
              </p>
            </div>
          </div>
        </div>

        {/* Simulator */}
        <div className="lg:col-span-5 bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-5 shadow-card space-y-4">
          <div>
            <h3 className="font-bold text-[15px] text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-violet-600" /> What-If Simulator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Adjust behavioral inputs and forecast outcomes with the trained model</p>
          </div>

          <form onSubmit={handleSimulate} className="space-y-3.5">
            {[['attendance','Attendance Rate (%)',0,100],['study_hours','Weekly Study Hours',0,40],
              ['assignments_completed','Assignments Completed (%)',0,100],
              ['previous_score','Prior Term Score (%)',0,100],['lms_logins','Weekly LMS Logins',0,30]
            ].map(([key, label, minV, maxV]) => (
              <div key={key}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
                  <span className="font-bold text-violet-600 dark:text-violet-400 tabular-nums">{simInput[key]}</span>
                </div>
                <input type="range" min={minV} max={maxV} value={simInput[key]}
                  onChange={e => setSimInput({ ...simInput, [key]: +e.target.value })}
                  className="w-full h-1.5 rounded-full accent-violet-600 cursor-pointer" />
              </div>
            ))}

            <button type="submit" disabled={simLoading}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm disabled:opacity-60 transition-colors">
              {simLoading ? 'Predicting…' : '⚡ Run ML Prediction'}
            </button>
          </form>

          {simResult && (
            <div className="p-4 rounded-xl bg-violet-600/8 border border-violet-500/20 space-y-3 animate-scale-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">Predicted Score</span>
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{simResult.predicted_score}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">At-Risk Probability</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{simResult.risk_probability}%</span>
                  <RiskBadge level={simResult.predicted_risk_level} />
                </div>
              </div>
              <p className="text-[10px] text-slate-400 pt-1 border-t border-violet-500/15">Source: {simResult.dataset_mode}</p>
            </div>
          )}
        </div>
      </div>

      {/* Student Predictions Table */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl shadow-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-navy-800">
          <h3 className="font-bold text-[15px] text-slate-900 dark:text-white">Student Risk &amp; Score Forecasts</h3>
          <p className="text-xs text-slate-500 mt-0.5">Ordered by ML-predicted at-risk probability — high risk first</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 dark:bg-navy-800/50">
              <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                {['Student','Attendance','Study Hrs','ML Predicted Score','Risk Probability','ML Forecast'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-navy-800">
              {student_predictions.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-800/30 transition-colors">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                    <p className="text-[11px] text-slate-400">{p.student_code} · {p.department}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm">{p.attendance}%</td>
                  <td className="px-4 py-3.5 text-sm">{p.study_hours} hrs</td>
                  <td className="px-4 py-3.5 font-bold text-violet-600 dark:text-violet-400">{p.predicted_score}%</td>
                  <td className="px-4 py-3.5 font-semibold">{p.risk_probability}%</td>
                  <td className="px-4 py-3.5"><RiskBadge level={p.predicted_risk_level} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
