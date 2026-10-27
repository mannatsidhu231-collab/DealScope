import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatCurrency, formatPctSimple, formatMultiple } from '../lib/format';
import { BarChart2, Calculator } from 'lucide-react';
import { RevenueEbitdaChart, MarginChart, FreeCashFlowChart } from '../components/Charts';

interface Deal { _id: string; name: string; target: string; currency: string; }
interface FinancialPeriod { _id: string; periodLabel: string; revenue?: number; ebitda?: number; netIncome?: number; operatingCashFlow?: number; freeCashFlow?: number; }
interface CalculatedMetrics { periodLabel: string; revenueGrowth?: number; grossMargin?: number; ebitdaMargin?: number; netProfitMargin?: number; netDebt?: number; freeCashFlow?: number; }

const FinancialsPage: React.FC = () => {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState('');
  const [periods, setPeriods] = useState<FinancialPeriod[]>([]);
  const [metrics, setMetrics] = useState<CalculatedMetrics[]>([]);
  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState('USD');

  useEffect(() => {
    api.get('/deals?sort=-updatedAt').then(r => {
      const d = r.data.data ?? [];
      setDeals(d);
      if (d.length > 0) { setSelectedDeal(d[0]._id); setCurrency(d[0].currency || 'USD'); }
    });
  }, []);

  useEffect(() => {
    if (!selectedDeal) return;
    setLoading(true);
    const deal = deals.find(d => d._id === selectedDeal);
    if (deal) setCurrency(deal.currency || 'USD');
    api.get(`/deals/${selectedDeal}/financials`)
      .then(r => { setPeriods(r.data.data.periods ?? []); setMetrics(r.data.data.metrics ?? []); })
      .finally(() => setLoading(false));
  }, [selectedDeal]);

  const chartData = metrics.map((m, i) => ({
    period: m.periodLabel,
    revenue: periods[i]?.revenue,
    ebitda: periods[i]?.ebitda,
    grossMargin: m.grossMargin,
    ebitdaMargin: m.ebitdaMargin,
    netProfitMargin: m.netProfitMargin,
    freeCashFlow: m.freeCashFlow,
  }));

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Financial Analysis</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Financial performance and trend analysis across deal workspaces.
          </p>
        </div>
        <select className="form-input" value={selectedDeal} onChange={e => setSelectedDeal(e.target.value)} style={{ width: 240 }}>
          {deals.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 240, borderRadius: 8 }} />)}
        </div>
      ) : periods.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BarChart2 size={36} className="empty-state-icon" />
            <p className="empty-state-title">No financial data</p>
            <p className="empty-state-text">Open a deal workspace and upload financial data to begin analysis.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Key metrics */}
          {metrics.length > 0 && (
            <div className="metric-grid" style={{ marginBottom: 24 }}>
              {(() => {
                const last = metrics[metrics.length - 1];
                const lastPeriod = periods[periods.length - 1];
                return [
                  { label: 'Latest Revenue', value: formatCurrency(lastPeriod?.revenue, currency) },
                  { label: 'Latest EBITDA', value: formatCurrency(lastPeriod?.ebitda, currency) },
                  { label: 'Revenue Growth', value: last.revenueGrowth != null ? `${last.revenueGrowth >= 0 ? '+' : ''}${last.revenueGrowth.toFixed(1)}%` : '—' },
                  { label: 'EBITDA Margin', value: last.ebitdaMargin != null ? `${last.ebitdaMargin.toFixed(1)}%` : '—' },
                  { label: 'Net Profit Margin', value: last.netProfitMargin != null ? `${last.netProfitMargin.toFixed(1)}%` : '—' },
                  { label: 'Free Cash Flow', value: formatCurrency(last.freeCashFlow, currency) },
                ].map(({ label, value }) => (
                  <div key={label} className="metric-tile">
                    <div className="metric-label">{label}</div>
                    <div className="metric-value num" style={{ fontSize: 18 }}>{value}</div>
                  </div>
                ));
              })()}
            </div>
          )}

          <div className="grid-2" style={{ gap: 20, marginBottom: 20 }}>
            <RevenueEbitdaChart data={chartData} currency={currency} />
            <MarginChart data={chartData} />
            <FreeCashFlowChart data={chartData} currency={currency} />
          </div>

          {/* Full financial table */}
          <div className="card" style={{ overflowX: 'auto' }}>
            <div className="card-header"><div className="section-title">Detailed Metrics — {periods.length} Period{periods.length !== 1 ? 's' : ''}</div></div>
            <table className="fin-table" style={{ minWidth: 500 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Metric</th>
                  {metrics.map(m => <th key={m.periodLabel}>{m.periodLabel}</th>)}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Revenue', vals: periods.map(p => formatCurrency(p.revenue, currency)) },
                  { label: 'EBITDA', vals: periods.map(p => formatCurrency(p.ebitda, currency)) },
                  { label: 'Net Income', vals: periods.map(p => formatCurrency(p.netIncome, currency)) },
                  { label: 'Op. Cash Flow', vals: periods.map(p => formatCurrency(p.operatingCashFlow, currency)) },
                  { label: 'Revenue Growth', vals: metrics.map(m => m.revenueGrowth != null ? `${m.revenueGrowth >= 0 ? '+' : ''}${m.revenueGrowth.toFixed(1)}%` : '—') },
                  { label: 'Gross Margin', vals: metrics.map(m => m.grossMargin != null ? `${m.grossMargin.toFixed(1)}%` : '—') },
                  { label: 'EBITDA Margin', vals: metrics.map(m => m.ebitdaMargin != null ? `${m.ebitdaMargin.toFixed(1)}%` : '—') },
                  { label: 'Net Profit Margin', vals: metrics.map(m => m.netProfitMargin != null ? `${m.netProfitMargin.toFixed(1)}%` : '—') },
                ].map(({ label, vals }) => (
                  <tr key={label}>
                    <td>{label}</td>
                    {vals.map((v, i) => <td key={i}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default FinancialsPage;
