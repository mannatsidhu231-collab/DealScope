import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatRelativeDate } from '../lib/format';
import { FileText, Download, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Report {
  _id: string;
  title: string;
  status: string;
  createdAt: string;
  deal: { name: string; acquirer: string; target: string } | string;
  metadata: { periodsAnalyzed: string[]; findingsCount: number; risksCount: number; competitorsCount: number };
}

interface Deal { _id: string; name: string; }

const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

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
    api.get(`/deals/${selectedDeal}/reports`)
      .then(r => setReports(r.data.data ?? []))
      .finally(() => setLoading(false));
  }, [selectedDeal]);

  const handleGenerate = async () => {
    if (!selectedDeal) return;
    setGenerating(true);
    try {
      await api.post(`/deals/${selectedDeal}/reports`);
      const r = await api.get(`/deals/${selectedDeal}/reports`);
      setReports(r.data.data ?? []);
    } catch { } finally { setGenerating(false); }
  };

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Reports</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Generate and manage due diligence reports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="form-input" value={selectedDeal} onChange={e => setSelectedDeal(e.target.value)} style={{ width: 220 }}>
            {deals.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={!selectedDeal || generating}>
            {generating ? <span className="spinner" /> : <><FileText size={14} /> Generate Report</>}
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 6 }} />)}
        </div>
      ) : reports.length === 0 ? (
        <div className="card">
          <div className="empty-state" style={{ padding: '64px 32px' }}>
            <FileText size={40} className="empty-state-icon" />
            <p className="empty-state-title">No reports generated</p>
            <p className="empty-state-text">Generate a due diligence report to export your analysis findings, valuation scenarios, and risk register.</p>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={!selectedDeal || generating}>
              {generating ? <span className="spinner" /> : <><FileText size={13} /> Generate Report</>}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reports.map(r => (
            <div key={r._id} className="card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {r.metadata.periodsAnalyzed?.length ?? 0} financial periods ·{' '}
                    {r.metadata.findingsCount} findings ·{' '}
                    {r.metadata.risksCount} risks ·{' '}
                    {r.metadata.competitorsCount} competitors
                    <span style={{ marginLeft: 10, color: 'var(--text-tertiary)' }}>
                      Generated {formatRelativeDate(r.createdAt)}
                    </span>
                  </div>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/reports/${r._id}`)}>
                  <ArrowRight size={13} /> View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
