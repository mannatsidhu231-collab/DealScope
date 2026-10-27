import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatCurrency, formatRelativeDate } from '../lib/format';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import { ShieldAlert, Plus, Edit3, Trash2, Filter } from 'lucide-react';
import Modal from '../components/Modal';
import { useToast } from '../contexts/ToastContext';

interface Deal { _id: string; name: string; target: string; }
interface RiskItem {
  _id: string; deal: string; title: string; category: string; severity: string;
  likelihood: string; status: string; financialImpact?: number; evidence?: string;
  mitigation?: string; riskOwner?: string; analystNotes?: string; createdAt: string;
}

const CATEGORIES = ['financial', 'operational', 'legal', 'market', 'strategic', 'regulatory', 'people', 'other'];
const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const LIKELIHOODS = ['unlikely', 'possible', 'likely', 'almost_certain'];
const STATUSES = ['open', 'mitigated', 'accepted', 'closed'];

const emptyForm = {
  title: '', category: 'financial', severity: 'medium', likelihood: 'possible',
  financialImpact: '', strategicImpact: '', evidence: '', source: '',
  riskOwner: '', mitigation: '', status: 'open', analystNotes: '',
};

const RisksPage: React.FC = () => {
  const { toast } = useToast();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState('');
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editRisk, setEditRisk] = useState<RiskItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    api.get('/deals?sort=-updatedAt').then(r => {
      const d = r.data.data ?? [];
      setDeals(d);
      if (d.length > 0) setSelectedDeal(d[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!selectedDeal) return;
    setLoading(true);
    const params: Record<string, string> = {};
    if (filterSeverity) params.severity = filterSeverity;
    if (filterStatus) params.status = filterStatus;
    api.get(`/deals/${selectedDeal}/risks`, { params })
      .then(r => setRisks(r.data.data ?? []))
      .finally(() => setLoading(false));
  }, [selectedDeal, filterSeverity, filterStatus]);

  const openCreate = () => {
    setEditRisk(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (r: RiskItem) => {
    setEditRisk(r);
    setForm({
      title: r.title, category: r.category, severity: r.severity, likelihood: r.likelihood,
      financialImpact: r.financialImpact?.toString() ?? '', strategicImpact: '',
      evidence: r.evidence ?? '', source: '', riskOwner: r.riskOwner ?? '',
      mitigation: r.mitigation ?? '', status: r.status, analystNotes: r.analystNotes ?? '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast('Risk title required', 'error'); return; }
    setSaving(true);
    try {
      const payload = { ...form, financialImpact: form.financialImpact ? Number(form.financialImpact) : undefined };
      if (editRisk) {
        await api.patch(`/deals/${selectedDeal}/risks/${editRisk._id}`, payload);
        toast('Risk updated', 'success');
      } else {
        await api.post(`/deals/${selectedDeal}/risks`, payload);
        toast('Risk added', 'success');
      }
      setShowModal(false);
      const r = await api.get(`/deals/${selectedDeal}/risks`);
      setRisks(r.data.data ?? []);
    } catch { toast('Failed to save risk', 'error'); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/deals/${selectedDeal}/risks/${id}`);
      setRisks(prev => prev.filter(r => r._id !== id));
      toast('Risk deleted', 'success');
    } catch { toast('Failed to delete', 'error'); }
  };

  const f = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [key]: e.target.value }));

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Risk Register</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Track and manage deal risks, mitigation strategies, and owners.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate} disabled={!selectedDeal}>
          <Plus size={14} /> Add Risk
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <select className="form-input" value={selectedDeal} onChange={e => setSelectedDeal(e.target.value)} style={{ width: 240 }}>
          {deals.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
        <select className="form-input" value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)} style={{ width: 160 }}>
          <option value="">All severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 160 }}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Summary */}
      {risks.length > 0 && (
        <div className="metric-grid" style={{ marginBottom: 20 }}>
          {['critical', 'high', 'medium', 'low'].map(sev => (
            <div key={sev} className="metric-tile">
              <div className="metric-label">{sev}</div>
              <div className="metric-value">{risks.filter(r => r.severity === sev).length}</div>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="skeleton" style={{ height: 200, borderRadius: 6 }} />
      ) : risks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <ShieldAlert size={36} className="empty-state-icon" />
            <p className="empty-state-title">{selectedDeal ? 'No risks registered' : 'Select a deal'}</p>
            <p className="empty-state-text">
              {selectedDeal ? 'Add risks manually or run financial analysis to auto-detect indicators.' : 'Choose a deal workspace to view its risk register.'}
            </p>
            {selectedDeal && <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={13} /> Add Risk</button>}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {risks.map(r => (
            <div key={r._id} className="card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                    <SeverityBadge severity={r.severity}>{r.severity}</SeverityBadge>
                    <StatusBadge status={r.status}>{r.status}</StatusBadge>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{r.category}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Likelihood: {r.likelihood.replace('_', ' ')}</span>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{r.title}</div>
                  {r.evidence && <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6, lineHeight: 1.5 }}>{r.evidence}</p>}
                  {r.mitigation && (
                    <div style={{ fontSize: 12, color: 'var(--accent-green-light)', fontStyle: 'italic' }}>
                      Mitigation: {r.mitigation}
                    </div>
                  )}
                  {r.riskOwner && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4 }}>Owner: {r.riskOwner}</div>}
                  {r.financialImpact && <div style={{ fontSize: 12, color: 'var(--accent-amber)', marginTop: 4 }}>Est. impact: {formatCurrency(r.financialImpact)}</div>}
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(r)}><Edit3 size={13} /></button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-red)' }} onClick={() => handleDelete(r._id)}><Trash2 size={13} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editRisk ? 'Edit Risk' : 'Add Risk'} size="lg"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner" /> : editRisk ? 'Save Changes' : 'Add Risk'}
          </button>
        </>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Risk Title *</label>
            <input className="form-input" value={form.title} onChange={f('title')} placeholder="Describe the risk…" />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={form.category} onChange={f('category')}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Severity</label>
              <select className="form-input" value={form.severity} onChange={f('severity')}>
                {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Likelihood</label>
              <select className="form-input" value={form.likelihood} onChange={f('likelihood')}>
                {LIKELIHOODS.map(l => <option key={l} value={l}>{l.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={form.status} onChange={f('status')}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Financial Impact (USD)</label>
              <input className="form-input" type="number" value={form.financialImpact} onChange={f('financialImpact')} placeholder="Optional" />
            </div>
            <div className="form-group">
              <label className="form-label">Risk Owner</label>
              <input className="form-input" value={form.riskOwner} onChange={f('riskOwner')} placeholder="Person or team" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Evidence</label>
            <textarea className="form-input" rows={2} value={form.evidence} onChange={f('evidence')} placeholder="Supporting evidence or data points…" />
          </div>
          <div className="form-group">
            <label className="form-label">Mitigation Plan</label>
            <textarea className="form-input" rows={2} value={form.mitigation} onChange={f('mitigation')} placeholder="Actions to reduce likelihood or impact…" />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RisksPage;
