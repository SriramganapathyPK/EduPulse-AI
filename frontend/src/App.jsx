import React, { useEffect, useState } from 'react';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import UploadPage from './pages/UploadPage';
import AnalyticsPage from './pages/AnalyticsPage';
import MLPredictorPage from './pages/MLPredictorPage';
import RecommendationsPage from './pages/RecommendationsPage';
import ChatbotPage from './pages/ChatbotPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import { api } from './api';

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'app'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('edupulse_theme') === 'dark';
  });
  const [institutionName, setInstitutionName] = useState('EduPulse University');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('edupulse_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    api
      .health()
      .then(() => setBackendStatus('ok'))
      .catch(() => setBackendStatus('error'));
    api
      .getSettings()
      .then((s) => {
        if (s.institution_name) setInstitutionName(s.institution_name);
      })
      .catch(() => {});
  }, []);

  const handleGetStarted = (targetTab = 'dashboard') => {
    setActiveTab(targetTab);
    setView('app');
  };

  const handleOpenStudentPlan = (studentId) => {
    setSelectedStudentId(studentId);
    setActiveTab('recommendations');
  };

  if (view === 'landing') {
    return (
      <LandingPage
        onGetStarted={handleGetStarted}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={(tab) => {
        if (tab !== 'recommendations' && tab !== 'students') setSelectedStudentId(null);
        setActiveTab(tab);
      }}
      onBackToLanding={() => setView('landing')}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      institutionName={institutionName}
      backendStatus={backendStatus}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage onNavigate={setActiveTab} onSelectStudent={handleOpenStudentPlan} />
      )}
      {activeTab === 'students' && (
        <StudentsPage
          preselectedStudentId={selectedStudentId}
          onOpenRecommendations={handleOpenStudentPlan}
        />
      )}
      {activeTab === 'upload' && <UploadPage />}
      {activeTab === 'analytics' && <AnalyticsPage />}
      {activeTab === 'ml' && <MLPredictorPage />}
      {activeTab === 'recommendations' && (
        <RecommendationsPage preselectedStudentId={selectedStudentId} />
      )}
      {activeTab === 'chatbot' && <ChatbotPage />}
      {activeTab === 'reports' && <ReportsPage />}
      {activeTab === 'settings' && (
        <SettingsPage
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onSettingsChanged={(s) => {
            if (s.institution_name) setInstitutionName(s.institution_name);
          }}
        />
      )}
    </Layout>
  );
}
