import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import { formatRelativeDate, formatDate } from '../lib/format';
import { Briefcase, Plus, ArrowRight, BarChart2, FileText, AlertTriangle, Clock } from 'lucide-react';
import { DealStatusBadge } from '../components/Badges';

interface Deal {
  _id: string;
  name: string;
  acquirer: string;
  target: string;
  industry: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  targetTransactionDate?: string;
}

const OverviewPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/deals?sort=-updatedAt').then(r => {
      setDeals(r.data.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const activeDeals = deals.filter(d => d.status === 'active');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div>
      {/* Welcome header */}
      <div style={{ marginBottom: 32, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
        <div>
          <h1 className="page-title">Good morning, {user?.name?.split(' ')[0]}.</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>{today}</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/deals?new=1')}>
          <Plus size={14} /> New Deal
        </button>
      </div>

      {/* Summary metrics */}
      <div className="metric-grid" style={{ marginBottom: 28 }}>
        <div className="metric-tile">
          <div className="metric-label">Active Deals</div>
          <div className="metric-value">{loading ? '—' : activeDeals.length}</div>
          <div className="metric-change change-neutral">Under analysis</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Total Workspaces</div>
          <div className="metric-value">{loading ? '—' : deals.length}</div>
          <div className="metric-change change-neutral">All time</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Upcoming Deadlines</div>
          <div className="metric-value">
            {loading ? '—' : deals.filter(d => d.targetTransactionDate && new Date(d.targetTransactionDate) > new Date()).length}
          </div>
          <div className="metric-change change-neutral">Scheduled closings</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">On Hold</div>
          <div className="metric-value">{loading ? '—' : deals.filter(d => d.status === 'on_hold').length}</div>
          <div className="metric-change change-neutral">Awaiting review</div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* Recent deals */}
        <div className="card">
          <div className="card-header">
            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Briefcase size={14} style={{ color: 'var(--accent-green)' }} />
              Recent Workspaces
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/deals')}>
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div>
            {loading ? (
              <div style={{ padding: 20 }}>
                {[1, 2, 3].map(i => (
                  <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                    <div className="skeleton" style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 6, borderRadius: 3 }} />
                      <div className="skeleton" style={{ height: 11, width: '40%', borderRadius: 3 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : deals.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 24px' }}>
                <Briefcase size={32} className="empty-state-icon" />
                <p className="empty-state-title">No deals yet</p>
                <p className="empty-state-text">Create your first deal workspace to start analyzing an acquisition.</p>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('/deals?new=1')}>
                  <Plus size={13} /> Create Deal
                </button>
              </div>
            ) : (
              <div>
                {deals.slice(0, 5).map((deal) => (
                  <div
                    key={deal._id}
                    onClick={() => navigate(`/deals/${deal._id}`)}
                    style={{
                      padding: '14px 20px',
                      borderBottom: '1px solid var(--border-light)',
                      cursor: 'pointer',
                      transition: 'background var(--transition)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-main)')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: 'var(--accent-green-pale)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, fontWeight: 700, color: 'var(--accent-green)', flexShrink: 0,
                    }}>
                      {deal.target[0].toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {deal.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {deal.acquirer} → {deal.target} · {deal.industry}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <DealStatusBadge status={deal.status} />
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>
                        {formatRelativeDate(deal.updatedAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Quick actions */}
          <div className="card">
            <div className="card-header">
              <div className="section-title">Quick Actions</div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { icon: Plus, label: 'New Deal Workspace', desc: 'Start a new M&A analysis', action: () => navigate('/deals?new=1') },
                { icon: BarChart2, label: 'Import Financial Data', desc: 'Upload CSV or Excel statements', action: () => navigate('/financials') },
                { icon: FileText, label: 'Generate Report', desc: 'Create a due diligence report', action: () => navigate('/reports') },
              ].map(({ icon: Icon, label, desc, action }) => (
                <button
                  key={label}
                  onClick={action}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
                    background: 'var(--bg-main)', border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)', cursor: 'pointer', textAlign: 'left',
                    transition: 'all var(--transition)', width: '100%',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-green)'; e.currentTarget.style.background = 'var(--accent-green-pale)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.background = 'var(--bg-main)'; }}
                >
                  <div style={{
                    width: 32, height: 32, background: 'var(--accent-green-pale)', borderRadius: 'var(--radius-sm)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Icon size={14} style={{ color: 'var(--accent-green)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1 }}>{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Upcoming deadlines */}
          <div className="card">
            <div className="card-header">
              <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={14} style={{ color: 'var(--accent-amber)' }} />
                Upcoming Deadlines
              </div>
            </div>
            <div>
              {deals.filter(d => d.targetTransactionDate).length === 0 ? (
                <div style={{ padding: '20px 20px', textAlign: 'center' }}>
                  <p style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>No scheduled transaction dates</p>
                </div>
              ) : (
                deals
                  .filter(d => d.targetTransactionDate)
                  .sort((a, b) => new Date(a.targetTransactionDate!).getTime() - new Date(b.targetTransactionDate!).getTime())
                  .slice(0, 3)
                  .map(d => (
                    <div key={d._id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{d.target}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{d.name}</div>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--accent-amber)', fontWeight: 500 }}>
                        {formatDate(d.targetTransactionDate)}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* Illustrative data notice */}
          <div className="alert alert-info" style={{ fontSize: 12 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>The sample deal uses <strong>illustrative fictional data</strong> for demonstration. No real company data is included.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
