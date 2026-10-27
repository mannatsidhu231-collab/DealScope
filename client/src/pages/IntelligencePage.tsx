import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { Plus, Globe, Edit3, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

interface Deal { _id: string; name: string; target: string; }
interface Competitor {
  _id: string; name: string; isTarget: boolean; industry?: string;
  businessModel?: string; strengths?: string[]; weaknesses?: string[];
  differentiators?: string[]; products?: string[]; customerSegments?: string[];
  geographies?: string[]; notes?: string;
}

const IntelligencePage: React.FC = () => {
  const { toast } = useToast();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState('');
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editComp, setEditComp] = useState<Competitor | null>(null);
  const [form, setForm] = useState({
    name: '', isTarget: false, industry: '', businessModel: '', pricing: '',
    strengths: '', weaknesses: '', opportunities: '', threats: '', differentiators: '',
    products: '', customerSegments: '', geographies: '', notes: '',
  });
  const [saving, setSaving] = useState(false);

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
    api.get(`/deals/${selectedDeal}/competitors`)
      .then(r => setCompetitors(r.data.data ?? []))
      .finally(() => setLoading(false));
  }, [selectedDeal]);

  const splitArr = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean);

  const openCreate = () => {
    setEditComp(null);
    setForm({ name: '', isTarget: false, industry: '', businessModel: '', pricing: '', strengths: '', weaknesses: '', opportunities: '', threats: '', differentiators: '', products: '', customerSegments: '', geographies: '', notes: '' });
    setShowModal(true);
  };

  const openEdit = (c: Competitor) => {
    setEditComp(c);
    setForm({
      name: c.name, isTarget: c.isTarget, industry: c.industry ?? '', businessModel: c.businessModel ?? '',
      pricing: '', strengths: c.strengths?.join('\n') ?? '', weaknesses: c.weaknesses?.join('\n') ?? '',
      opportunities: '', threats: '', differentiators: c.differentiators?.join('\n') ?? '',
      products: c.products?.join('\n') ?? '', customerSegments: c.customerSegments?.join('\n') ?? '',
      geographies: c.geographies?.join('\n') ?? '', notes: c.notes ?? '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast('Name required', 'error'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name, isTarget: form.isTarget, industry: form.industry,
        businessModel: form.businessModel, pricing: form.pricing,
        strengths: splitArr(form.strengths), weaknesses: splitArr(form.weaknesses),
        differentiators: splitArr(form.differentiators), products: splitArr(form.products),
        customerSegments: splitArr(form.customerSegments), geographies: splitArr(form.geographies),
        notes: form.notes,
      };
      if (editComp) {
        await api.patch(`/deals/${selectedDeal}/competitors/${editComp._id}`, payload);
        toast('Updated', 'success');
      } else {
        await api.post(`/deals/${selectedDeal}/competitors`, payload);
        toast('Added competitor', 'success');
      }
      setShowModal(false);
      const r = await api.get(`/deals/${selectedDeal}/competitors`);
      setCompetitors(r.data.data ?? []);
    } catch { toast('Failed to save', 'error'); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/deals/${selectedDeal}/competitors/${id}`);
      setCompetitors(prev => prev.filter(c => c._id !== id));
      toast('Deleted', 'success');
    } catch { toast('Failed to delete', 'error'); }
  };

  const f = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [key]: e.target.value }));

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Market Intelligence</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Competitive landscape and strategic positioning analysis.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="form-input" value={selectedDeal} onChange={e => setSelectedDeal(e.target.value)} style={{ width: 220 }}>
            {deals.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={openCreate} disabled={!selectedDeal}>
            <Plus size={14} /> Add Profile
          </button>
        </div>
      </div>

      {/* Comparison matrix */}
      {competitors.length > 1 && (
        <div className="card" style={{ marginBottom: 20, overflowX: 'auto' }}>
          <div className="card-header"><div className="section-title">Competitor Comparison Matrix</div></div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Company</th><th>Industry</th><th>Business Model</th><th>Products/Services</th><th>Key Segments</th><th>Differentiators</th>
              </tr>
            </thead>
            <tbody>
              {competitors.map(c => (
                <tr key={c._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{c.name}</strong>
                      {c.isTarget && <span className="badge badge-info">Target</span>}
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>{c.industry || '—'}</td>
                  <td style={{ fontSize: 12, maxWidth: 200 }}>{c.businessModel || '—'}</td>
                  <td style={{ fontSize: 12 }}>{c.products?.slice(0, 2).join(', ') || '—'}</td>
                  <td style={{ fontSize: 12 }}>{c.customerSegments?.slice(0, 2).join(', ') || '—'}</td>
                  <td style={{ fontSize: 12 }}>{c.differentiators?.slice(0, 2).join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Competitor cards */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 160, borderRadius: 6 }} />)}
        </div>
      ) : competitors.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Globe size={36} className="empty-state-icon" />
            <p className="empty-state-title">No competitor profiles</p>
            <p className="empty-state-text">Add profiles for the target company and its competitors to build a competitive intelligence picture.</p>
            <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={!selectedDeal}><Plus size={13} /> Add Profile</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {competitors.map(c => (
            <div key={c._id} className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: c.isTarget ? 'var(--accent-green-pale)' : 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: c.isTarget ? 'var(--accent-green)' : 'var(--text-secondary)', flexShrink: 0 }}>
                    {c.name[0].toUpperCase()}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="section-title">{c.name}</span>
                      {c.isTarget && <span className="badge badge-info">Target</span>}
                    </div>
                    {c.industry && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.industry}</div>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}><Edit3 size={13} /></button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-red)' }} onClick={() => handleDelete(c._id)}><Trash2 size={13} /></button>
                </div>
              </div>
              <div className="card-body">
                {c.businessModel && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>{c.businessModel}</p>}
                <div className="grid-2" style={{ gap: 16 }}>
                  {c.strengths && c.strengths.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent-green-light)', marginBottom: 6 }}>Strengths</div>
                      <ul style={{ paddingLeft: 14 }}>
                        {c.strengths.map((s, i) => <li key={i} style={{ fontSize: 13, marginBottom: 3 }}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {c.weaknesses && c.weaknesses.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent-red)', marginBottom: 6 }}>Weaknesses</div>
                      <ul style={{ paddingLeft: 14 }}>
                        {c.weaknesses.map((w, i) => <li key={i} style={{ fontSize: 13, marginBottom: 3 }}>{w}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
                {c.differentiators && c.differentiators.length > 0 && (
                  <div style={{ marginTop: 14, borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: 6 }}>Key Differentiators</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {c.differentiators.map((d, i) => <span key={i} className="badge badge-neutral">{d}</span>)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editComp ? 'Edit Competitor Profile' : 'Add Competitor Profile'} size="lg"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? <span className="spinner" /> : 'Save'}</button>
        </>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input className="form-input" value={form.name} onChange={f('name')} />
            </div>
            <div className="form-group">
              <label className="form-label">Industry</label>
              <input className="form-input" value={form.industry} onChange={f('industry')} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="isTarget" checked={!!form.isTarget} onChange={e => setForm(p => ({ ...p, isTarget: e.target.checked }))} />
            <label htmlFor="isTarget" className="form-label" style={{ margin: 0 }}>This is the target company</label>
          </div>
          <div className="form-group">
            <label className="form-label">Business Model</label>
            <textarea className="form-input" rows={2} value={form.businessModel} onChange={f('businessModel')} placeholder="How the company generates revenue…" />
          </div>
          {[
            { label: 'Strengths', key: 'strengths', hint: 'One per line' },
            { label: 'Weaknesses', key: 'weaknesses', hint: 'One per line' },
            { label: 'Key Differentiators', key: 'differentiators', hint: 'One per line' },
            { label: 'Products / Services', key: 'products', hint: 'One per line' },
            { label: 'Customer Segments', key: 'customerSegments', hint: 'One per line' },
          ].map(({ label, key, hint }) => (
            <div className="form-group" key={key}>
              <label className="form-label">{label}</label>
              <textarea className="form-input" rows={2} value={form[key as keyof typeof form] as string}
                onChange={f(key)} placeholder={hint} />
            </div>
          ))}
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-input" rows={2} value={form.notes} onChange={f('notes')} />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default IntelligencePage;
