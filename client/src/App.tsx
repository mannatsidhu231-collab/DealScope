import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OverviewPage from './pages/OverviewPage';
import DealsPage from './pages/DealsPage';
import DealDetailPage from './pages/DealDetailPage';
import FinancialsPage from './pages/FinancialsPage';
import IntelligencePage from './pages/IntelligencePage';
import RisksPage from './pages/RisksPage';
import ReportsPage from './pages/ReportsPage';
import ReportDetailPage from './pages/ReportDetailPage';
import SettingsPage from './pages/SettingsPage';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/deals': 'Deal Workspaces',
  '/companies': 'Companies',
  '/financials': 'Financial Analysis',
  '/intelligence': 'Market Intelligence',
  '/valuation': 'Synergy & Valuation',
  '/risks': 'Risk Register',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

const AppLayout: React.FC = () => {
  const pathname = window.location.pathname;
  const title = PAGE_TITLES[pathname] ?? 'DealScope';

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <header className="header">
          <div className="header-title">{title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const ProtectedRoute: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-main)' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children ? <>{children}</> : <Outlet />;
};

// Placeholder for pages without a dedicated component
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <div>
    <h1 className="page-title" style={{ marginBottom: 24 }}>{title}</h1>
    <div className="card">
      <div className="empty-state" style={{ padding: '64px 32px' }}>
        <p className="empty-state-title">{title}</p>
        <p className="empty-state-text">
          Use the Deal Workspaces section to access deal-specific {title.toLowerCase()} features.
        </p>
      </div>
    </div>
  </div>
);

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/deals" element={<DealsPage />} />
              <Route path="/deals/:dealId" element={<DealDetailPage />} />
              <Route path="/companies" element={<PlaceholderPage title="Companies" />} />
              <Route path="/financials" element={<FinancialsPage />} />
              <Route path="/intelligence" element={<IntelligencePage />} />
              <Route path="/valuation" element={<PlaceholderPage title="Synergy & Valuation" />} />
              <Route path="/risks" element={<RisksPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/reports/:reportId" element={<ReportDetailPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
