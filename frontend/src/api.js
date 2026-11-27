const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      detail = errData.detail || detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

export const api = {
  health: () => request('/api/health'),
  getDashboard: () => request('/api/dashboard'),

  getStudents: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.department && params.department !== 'All') qs.set('department', params.department);
    if (params.risk_level && params.risk_level !== 'All') qs.set('risk_level', params.risk_level);
    const qStr = qs.toString();
    return request(`/api/students${qStr ? `?${qStr}` : ''}`);
  },
  getStudentProfile: (id) => request(`/api/students/${id}`),
  createStudent: (data) =>
    request('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  updateStudent: (id, data) =>
    request(`/api/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteStudent: (id) => request(`/api/students/${id}`, { method: 'DELETE' }),

  uploadDataset: (file, targetType = 'students', replaceDemo = false) => {
    const form = new FormData();
    form.append('file', file);
    form.append('target_type', targetType);
    form.append('replace_demo', String(replaceDemo));
    return request('/api/upload', { method: 'POST', body: form });
  },
  getUploadHistory: () => request('/api/upload/history'),
  getTemplateUrl: (target = 'students') => `${API_BASE}/api/upload/template?target=${target}`,

  getAnalytics: () => request('/api/analytics'),

  getMlStatus: () => request('/api/ml/status'),
  trainMlModel: () => request('/api/ml/train', { method: 'POST' }),
  predictMl: (data) =>
    request('/api/ml/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  getRecommendations: (studentId = null) =>
    request(`/api/recommendations${studentId ? `?student_id=${studentId}` : ''}`),

  sendChat: (message) =>
    request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    }),

  getFacultyReportJson: () => request('/api/reports/faculty?format=json'),
  getFacultyReportCsvUrl: () => `${API_BASE}/api/reports/faculty?format=csv`,
  getStudentReportJson: (id) => request(`/api/reports/student/${id}?format=json`),
  getStudentReportCsvUrl: (id) => `${API_BASE}/api/reports/student/${id}?format=csv`,

  getSettings: () => request('/api/settings'),
  updateSettings: (data) =>
    request('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  resetDemoData: () => request('/api/settings/reset-demo', { method: 'POST' }),
};
