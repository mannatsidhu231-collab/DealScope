import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { formatRelativeDate } from '../lib/format';
import { Plus, Search, Briefcase, ArrowRight, Trash2, Edit3 } from 'lucide-react';
import { DealStatusBadge } from '../components/Badges';
import Modal from '../components/Modal';
import { useToast } from '../contexts/ToastContext';

interface Deal {
  _id: string;
  name: string;
  acquirer: string;
  target: string;
  industry: string;
  geography: string;
  status: string;
  thesis: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  targetTransactionDate?: string;
}

const DEAL_STATUSES = ['active', 'on_hold', 'completed', 'terminated', 'archived'];
const INDUSTRIES = [
  'Industrial Automation Software', 'SaaS / Software', 'Healthcare Technology',
  'Financial Services', 'Consumer Products', 'Manufacturing', 'Energy',
  'Retail / E-Commerce', 'Media & Entertainment', 'Real Estate', 'Other',
];

const emptyForm = {
  name: '', acquirer: '', target: '', industry: '',
  geography: '', thesis: '', status: 'active', currency: 'USD', targetTransactionDate: '',
};

const DealsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(searchParams.get('new') === '1');
  const [editDeal, setEditDeal] = useState<Deal | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<Deal | null>(null);

  const fetchDeals = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { sort: '-updatedAt' };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const r = await api.get('/deals', { params });
      setDeals(r.data.data ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDeals(); }, [statusFilter, search]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Deal name required';
    if (!form.acquirer.trim()) e.acquirer = 'Acquirer required';
    if (!form.target.trim()) e.target = 'Target required';
    if (!form.industry.trim()) e.industry = 'Industry required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const openCreate = () => {
    setEditDeal(null);
    setForm(emptyForm);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (deal: Deal) => {
    setEditDeal(deal);
    setForm({
      name: deal.name, acquirer: deal.acquirer, target: deal.target,
      industry: deal.industry, geography: deal.geography, thesis: deal.thesis,
      status: deal.status, currency: deal.currency,
      targetTransactionDate: deal.targetTransactionDate ? deal.targetTransactionDate.split('T')[0] : '',
    });
    setErrors({});
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, targetTransactionDate: form.targetTransactionDate || undefined };
      if (editDeal) {
        await api.patch(`/deals/${editDeal._id}`, payload);
        toast('Deal updated', 'success');
      } else {
        const r = await api.post('/deals', payload);
        toast('Deal created', 'success');
        setShowModal(false);
        navigate(`/deals/${r.data.data._id}`);
        return;
      }
      setShowModal(false);
      await fetchDeals();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to save';
      toast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (deal: Deal) => {
    try {
      await api.delete(`/deals/${deal._id}`);
      toast('Deal deleted', 'success');
      setDeleteConfirm(null);
      await fetchDeals();
    } catch {
      toast('Failed to delete deal', 'error');
    }
  };

  const f = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [key]: e.target.value }));

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Deal Workspaces</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            {deals.length} workspace{deals.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={14} /> New Deal
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            className="form-input"
            placeholder="Search deals…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select className="form-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 160 }}>
          <option value="">All statuses</option>
          {DEAL_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {/* Deals list */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 6 }} />)}
        </div>
      ) : deals.length === 0 ? (
        <div className="card">
          <div className="empty-state" style={{ padding: '64px 32px' }}>
            <Briefcase size={40} className="empty-state-icon" />
            <p className="empty-state-title">{search || statusFilter ? 'No deals match your filters' : 'No deals yet'}</p>
            <p className="empty-state-text">
              {search || statusFilter ? 'Try adjusting your search.' : 'Create your first deal workspace to start an M&A analysis.'}
            </p>
            {!search && !statusFilter && (
              <button className="btn btn-primary" onClick={openCreate}><Plus size={13} /> Create Deal</button>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {deals.map(deal => (
            <div
              key={deal._id}
              className="card"
              style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 20, cursor: 'pointer', transition: 'box-shadow var(--transition)' }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = '')}
            >
              <div
                style={{ flex: 1, minWidth: 0 }}
                onClick={() => navigate(`/deals/${deal._id}`)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{deal.name}</span>
                  <DealStatusBadge status={deal.status} />
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  <span style={{ fontWeight: 500 }}>{deal.acquirer}</span>
                  <span style={{ margin: '0 6px', color: 'var(--text-tertiary)' }}>→</span>
                  <span>{deal.target}</span>
                  <span style={{ margin: '0 8px', color: 'var(--border-strong)' }}>·</span>
                  <span>{deal.industry}</span>
                  {deal.geography && <><span style={{ margin: '0 8px', color: 'var(--border-strong)' }}>·</span><span>{deal.geography}</span></>}
                </div>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', flexShrink: 0, textAlign: 'right' }}>
                <div>{formatRelativeDate(deal.updatedAt)}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => { e.stopPropagation(); openEdit(deal); }}
                  aria-label="Edit deal"
                >
                  <Edit3 size={13} />
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirm(deal); }}
                  aria-label="Delete deal"
                  style={{ color: 'var(--accent-red)' }}
                >
                  <Trash2 size={13} />
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => navigate(`/deals/${deal._id}`)}
                  aria-label="Open deal"
                >
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setSearchParams({}); }}
        title={editDeal ? `Edit: ${editDeal.name}` : 'New Deal Workspace'}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setSearchParams({}); }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" /> : editDeal ? 'Save Changes' : 'Create Deal'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Deal Name *</label>
            <input className="form-input" placeholder="e.g., NovaCast Technologies Acquisition" value={form.name} onChange={f('name')} />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Acquirer *</label>
              <input className="form-input" placeholder="Acquiring company" value={form.acquirer} onChange={f('acquirer')} />
              {errors.acquirer && <span className="form-error">{errors.acquirer}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Target *</label>
              <input className="form-input" placeholder="Target company" value={form.target} onChange={f('target')} />
              {errors.target && <span className="form-error">{errors.target}</span>}
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Industry *</label>
              <select className="form-input" value={form.industry} onChange={f('industry')}>
                <option value="">Select industry</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
              {errors.industry && <span className="form-error">{errors.industry}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Geography</label>
              <input className="form-input" placeholder="e.g., North America" value={form.geography} onChange={f('geography')} />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={form.status} onChange={f('status')}>
                {DEAL_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select className="form-input" value={form.currency} onChange={f('currency')}>
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Target Transaction Date</label>
            <input className="form-input" type="date" value={form.targetTransactionDate} onChange={f('targetTransactionDate')} />
          </div>
          <div className="form-group">
            <label className="form-label">Deal Thesis</label>
            <textarea className="form-input" rows={4} placeholder="Describe the strategic rationale and expected value creation…" value={form.thesis} onChange={f('thesis')} />
            <span className="form-hint">{form.thesis.length}/2000 characters</span>
          </div>
        </div>
      </Modal>

      {/* Delete confirm */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Deal"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Delete</button>
          </>
        }
      >
        <p className="body-text">
          Are you sure you want to delete <strong>{deleteConfirm?.name}</strong>? This will permanently remove all associated data including documents, financials, findings, and reports.
        </p>
      </Modal>
    </div>
  );
};

export default DealsPage;
