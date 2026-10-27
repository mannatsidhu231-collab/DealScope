import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { User, Bell, Lock, Info } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title">Settings</h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Manage your account and workspace preferences.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 640 }}>
        {/* Profile */}
        <div className="card">
          <div className="card-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={14} style={{ color: 'var(--accent-green)' }} /> Profile
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20 }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: 'var(--accent-green-pale)', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 20, fontWeight: 700, color: 'var(--accent-green)',
              }}>
                {user?.name?.[0]?.toUpperCase() ?? 'A'}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{user?.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{user?.email}</div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 3, textTransform: 'capitalize' }}>Role: {user?.role}</div>
              </div>
            </div>
            <div className="alert alert-info" style={{ fontSize: 12 }}>
              <Info size={12} />
              Profile editing is not available in this version.
            </div>
          </div>
        </div>

        {/* API Status */}
        <div className="card">
          <div className="card-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={14} style={{ color: 'var(--accent-green)' }} /> AI Configuration
            </div>
          </div>
          <div className="card-body">
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.6 }}>
              AI features (commentary, due diligence questions, deal assessment, and contextual Q&A) require an OpenAI API key configured on the server.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Configure in server/.env', value: 'OPENAI_API_KEY=sk-...' },
                { label: 'Recommended model', value: 'gpt-4o-mini (default)' },
                { label: 'Premium model', value: 'gpt-4o for best results' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                  <span className="muted">{label}</span>
                  <code style={{ fontSize: 12, background: 'var(--bg-surface-2)', padding: '1px 6px', borderRadius: 3, color: 'var(--text-primary)' }}>{value}</code>
                </div>
              ))}
            </div>
            <div className="alert alert-warning" style={{ marginTop: 16, fontSize: 12 }}>
              <Lock size={12} style={{ flexShrink: 0 }} />
              API keys are read from server environment variables and never exposed to the browser.
            </div>
          </div>
        </div>

        {/* About */}
        <div className="card">
          <div className="card-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={14} style={{ color: 'var(--accent-green)' }} /> About DealScope
            </div>
          </div>
          <div className="card-body">
            {[
              { label: 'Version', value: '1.0.0' },
              { label: 'Frontend', value: 'React + Vite + TypeScript' },
              { label: 'Backend', value: 'Node.js + Express + TypeScript' },
              { label: 'Database', value: 'MongoDB + Mongoose' },
              { label: 'Charts', value: 'Recharts' },
              { label: 'AI Provider', value: 'OpenAI (optional)' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                <span className="muted">{label}</span>
                <span style={{ fontWeight: 500 }}>{value}</span>
              </div>
            ))}
            <div className="alert alert-info" style={{ marginTop: 16, fontSize: 12 }}>
              <Info size={12} />
              All financial calculations are deterministic. AI features clearly indicate when responses are model-generated.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
