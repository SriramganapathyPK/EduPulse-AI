import React, { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Pencil, Trash2, Eye, X, Sparkles, FileDown, Filter, ChevronUp, ChevronDown } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import { api } from '../api';
import { RiskBadge, GradeBadge, LoadingState, ErrorBanner, EmptyState, TableRowSkeleton, CHART_TOOLTIP_STYLE } from '../components/UI';

const EMPTY_FORM = {
  student_code: '', name: '', email: '', department: 'Computer Science',
  semester: 3, attendance: 82, study_hours: 12, assignments_completed: 85,
  previous_score: 76, lms_logins: 7, math_score: 78, science_score: 75,
  english_score: 80, cs_score: 84, history_score: 74,
};

const DEPTS = ['All', 'Computer Science', 'Data Science', 'Mathematics', 'Information Tech', 'General Studies'];

export default function StudentsPage({ preselectedStudentId, onOpenRecommendations }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');
  const [department, setDept]   = useState('All');
  const [riskLevel, setRisk]    = useState('All');
  const [sortField, setSortField] = useState('id');
  const [sortDir, setSortDir]   = useState('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [formError, setFormError] = useState('');

  const [profileData, setProfileData]     = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true); setError('');
    try { setStudents(await api.getStudents({ search, department, risk_level: riskLevel })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [search, department, riskLevel]);

  useEffect(() => {
    const t = setTimeout(loadStudents, 220);
    return () => clearTimeout(t);
  }, [loadStudents]);

  useEffect(() => {
    if (preselectedStudentId) openProfile(preselectedStudentId);
  }, [preselectedStudentId]);

  const sortedStudents = [...students].sort((a, b) => {
    const mult = sortDir === 'asc' ? 1 : -1;
    return (a[sortField] > b[sortField] ? 1 : -1) * mult;
  });

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronUp className="w-3 h-3 opacity-20" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-violet-500" /> : <ChevronDown className="w-3 h-3 text-violet-500" />;
  };

  const openAdd = () => { setEditingId(null); setForm(EMPTY_FORM); setFormError(''); setModalOpen(true); };
  const openEdit = (s) => {
    setEditingId(s.id);
    setForm({ student_code: s.student_code, name: s.name, email: s.email || '', department: s.department,
      semester: s.semester, attendance: s.attendance, study_hours: s.study_hours,
      assignments_completed: s.assignments_completed, previous_score: s.previous_score, lms_logins: s.lms_logins,
      math_score: s.math_score, science_score: s.science_score, english_score: s.english_score,
      cs_score: s.cs_score, history_score: s.history_score });
    setFormError(''); setModalOpen(true);
  };
  const openProfile = async (id) => {
    setProfileLoading(true);
    try { setProfileData(await api.getStudentProfile(id)); }
    catch (e) { setError(e.message); }
    finally { setProfileLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true); setFormError('');
    try {
      const payload = { ...form, semester: +form.semester, attendance: +form.attendance, study_hours: +form.study_hours,
        assignments_completed: +form.assignments_completed, previous_score: +form.previous_score, lms_logins: +form.lms_logins,
        math_score: +form.math_score, science_score: +form.science_score, english_score: +form.english_score,
        cs_score: +form.cs_score, history_score: +form.history_score };
      editingId ? await api.updateStudent(editingId, payload) : await api.createStudent(payload);
      setModalOpen(false); await loadStudents();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (s) => {
    if (!confirm(`Delete ${s.name} (${s.student_code})?`)) return;
    try { await api.deleteStudent(s.id); if (profileData?.student?.id === s.id) setProfileData(null); await loadStudents(); }
    catch (e) { setError(e.message); }
  };

  const FieldInput = ({ label, field, type = 'number', min, max, step = '0.1', required = true, fullSpan = false }) => (
    <div className={fullSpan ? 'col-span-2 sm:col-span-full' : ''}>
      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">{label}</label>
      <input type={type} min={min} max={max} step={type === 'number' ? step : undefined}
        required={required} value={form[field]}
        onChange={e => setForm({ ...form, [field]: e.target.value })}
        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700
          bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500
          focus:ring-1 focus:ring-violet-500/30 transition-colors" />
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-up">

      {/* Toolbar */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl p-4 shadow-card">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, code, email or department…"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700
                bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500
                focus:ring-1 focus:ring-violet-500/30 transition-colors" />
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={department} onChange={e => setDept(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700
                bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500">
              {DEPTS.map(d => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
            </select>
            <select value={riskLevel} onChange={e => setRisk(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700
                bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500">
              <option value="All">All Risk Levels</option>
              <option value="High">High Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="Low">Low Risk</option>
            </select>
            <button onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600
                hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm transition-colors">
              <Plus className="w-4 h-4" /> Add Student
            </button>
          </div>
        </div>
        {(search || department !== 'All' || riskLevel !== 'All') && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-navy-800">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500">Filtered: <strong className="text-slate-700 dark:text-slate-200">{students.length}</strong> students</span>
            <button onClick={() => { setSearch(''); setDept('All'); setRisk('All'); }}
              className="ml-auto text-xs text-violet-600 dark:text-violet-400 hover:underline">Clear filters</button>
          </div>
        )}
      </div>

      <ErrorBanner error={error} onRetry={loadStudents} />

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl shadow-card overflow-hidden">
        {loading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-navy-800/60">
                <tr>{['Student','Department','Marks','Grade','Attendance','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {h}
                  </th>
                ))}</tr>
              </thead>
              <tbody>{[...Array(5)].map((_,i) => <TableRowSkeleton key={i} cols={7} />)}</tbody>
            </table>
          </div>
        ) : sortedStudents.length === 0 ? (
          <EmptyState icon={Users} title="No students found"
            description="Try adjusting your search or filters, or add a new student."
            action={<button onClick={openAdd} className="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700">Add Student</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 dark:bg-navy-800/50 border-b border-slate-100 dark:border-navy-800">
                <tr>
                  {[['name','Student'],['department','Department'],['average_marks','Avg Marks'],['grade','Grade'],['attendance','Attendance'],null,null].map((col, i) => (
                    <th key={i} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-500">
                      {col ? (
                        <button onClick={() => toggleSort(col[0])} className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                          {col[1]} <SortIcon field={col[0]} />
                        </button>
                      ) : i === 5 ? 'Status' : 'Actions'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-navy-800">
                {sortedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-800/30 transition-colors group">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{s.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{s.student_code} · Sem {s.semester}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">{s.department}</td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{s.average_marks}%</td>
                    <td className="px-4 py-3.5"><GradeBadge grade={s.grade} /></td>
                    <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">{s.attendance}%</td>
                    <td className="px-4 py-3.5"><RiskBadge level={s.risk_level} /></td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openProfile(s.id)} title="View Profile"
                          className="p-1.5 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-violet-500/10">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => openEdit(s)} title="Edit"
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-navy-700">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(s)} title="Delete"
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-slate-100 dark:border-navy-800 bg-slate-50/40 dark:bg-navy-800/20">
              <p className="text-xs text-slate-400">{students.length} student{students.length !== 1 ? 's' : ''} · Click column headers to sort</p>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2.5xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-card-lg animate-scale-in">
            <div className="sticky top-0 bg-white dark:bg-navy-900 px-6 py-4 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {editingId ? 'Edit Student Record' : 'Add New Student'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Average marks are calculated automatically from subject scores</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              {formError && <ErrorBanner error={formError} />}

              <div className="grid sm:grid-cols-2 gap-4">
                <FieldInput label="Full Name *" field="name" type="text" />
                <FieldInput label="Student Code (auto if blank)" field="student_code" type="text" required={false} />
                <FieldInput label="Email Address" field="email" type="email" required={false} />
                <FieldInput label="Department" field="department" type="text" />
                <FieldInput label="Semester" field="semester" min="1" max="12" step="1" />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-slate-100 dark:bg-navy-800" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                    ML Behavioral Features
                  </span>
                  <div className="h-px flex-1 bg-slate-100 dark:bg-navy-800" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[['attendance','Attendance %',0,100],['study_hours','Study Hrs/Wk',0,80],
                    ['assignments_completed','Assignments %',0,100],['previous_score','Prior Score %',0,100],
                    ['lms_logins','LMS Logins/Wk',0,100]].map(([f,l,mn,mx]) => (
                    <FieldInput key={f} label={l} field={f} min={mn} max={mx} />
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-slate-100 dark:bg-navy-800" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Subject Scores (0–100)</span>
                  <div className="h-px flex-1 bg-slate-100 dark:bg-navy-800" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[['math_score','Math'],['science_score','Science'],['english_score','English'],
                    ['cs_score','Comp Sci'],['history_score','History']].map(([f,l]) => (
                    <FieldInput key={f} label={l} field={f} min={0} max={100} />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-navy-800">
                <button type="button" onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-violet-sm disabled:opacity-60 transition-colors">
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {(profileData || profileLoading) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2.5xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-card-lg animate-scale-in">
            {profileLoading ? <LoadingState message="Loading student profile & ML forecast…" /> : profileData && (
              <div className="p-6 space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-navy-800 pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{profileData.student.name}</h3>
                      <RiskBadge level={profileData.student.risk_level} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{profileData.student.student_code} · {profileData.student.department} · Sem {profileData.student.semester}</p>
                  </div>
                  <button onClick={() => setProfileData(null)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Metric cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Current Avg', value: `${profileData.student.average_marks}%`, sub: `Grade ${profileData.student.grade}`, accent: false },
                    { label: 'Attendance', value: `${profileData.student.attendance}%`, sub: 'Class attendance', accent: false },
                    { label: 'ML Predicted', value: `${profileData.ml_prediction.predicted_score}%`, sub: 'Score forecast', accent: true },
                    { label: 'Risk Probability', value: `${profileData.ml_prediction.risk_probability}%`, sub: profileData.ml_prediction.predicted_risk_level, accent: true },
                  ].map(({ label, value, sub, accent }) => (
                    <div key={label} className={`p-3.5 rounded-xl border ${accent
                      ? 'bg-violet-600/8 border-violet-500/20'
                      : 'bg-slate-50 dark:bg-navy-800/60 border-slate-100 dark:border-navy-800'}`}>
                      <p className={`text-[10px] font-semibold uppercase tracking-wide ${accent ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500'}`}>{label}</p>
                      <p className={`text-lg font-extrabold mt-0.5 ${accent ? 'text-violet-700 dark:text-violet-200' : 'text-slate-900 dark:text-white'}`}>{value}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>
                    </div>
                  ))}
                </div>

                {/* Radar + weak subjects */}
                <div className="grid md:grid-cols-2 gap-5 items-center">
                  <div className="h-60 bg-slate-50 dark:bg-navy-800/40 rounded-xl p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={[
                        { subject: 'Math', score: profileData.student.math_score },
                        { subject: 'Science', score: profileData.student.science_score },
                        { subject: 'English', score: profileData.student.english_score },
                        { subject: 'Comp Sci', score: profileData.student.cs_score },
                        { subject: 'History', score: profileData.student.history_score },
                      ]}>
                        <PolarGrid strokeOpacity={0.2} />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Radar dataKey="score" stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.3} strokeWidth={2} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Priority Focus Subjects</p>
                    {profileData.recommendations.weak_subjects.map((w) => (
                      <div key={w.subject} className="p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white">{w.subject}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{w.activities[0]}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-bold text-violet-600 dark:text-violet-400">{w.current_score}%</span>
                          <p className="text-[10px] text-slate-400">→ {w.target_score}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-slate-100 dark:border-navy-800">
                  <a href={api.getStudentReportCsvUrl(profileData.student.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold hover:border-violet-500 transition-colors">
                    <FileDown className="w-4 h-4" /> Download CSV
                  </a>
                  <button onClick={() => { const id = profileData.student.id; setProfileData(null); onOpenRecommendations(id); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-violet-sm transition-colors">
                    <Sparkles className="w-4 h-4" /> Open Weekly Study Plan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
