import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { formatDate, formatCurrency, formatPctSimple, formatMultiple, formatRelativeDate } from '../lib/format';
import { DealStatusBadge, SeverityBadge, StatusBadge } from '../components/Badges';
import {
  RevenueEbitdaChart, MarginChart, CashFlowQualityChart,
  LeverageChart, ReceivablesChart, FreeCashFlowChart
} from '../components/Charts';
import FileUpload, { DocStatusIcon, FileTypeIcon } from '../components/FileUpload';
import Modal from '../components/Modal';
import { useToast } from '../contexts/ToastContext';
import {
  ArrowLeft, BarChart2, FileText, Globe, Calculator, ShieldAlert,
  MessageSquare, AlertTriangle, Plus, Trash2, Upload, RefreshCw,
  Loader, BrainCircuit, CheckCircle, ChevronDown
} from 'lucide-react';

type TabId = 'overview' | 'financials' | 'market' | 'synergies' | 'risks' | 'documents' | 'reports' | 'chat';

interface Deal {
  _id: string; name: string; acquirer: string; target: string;
  industry: string; geography: string; thesis: string; status: string;
  currency: string; targetTransactionDate?: string; createdAt: string;
}
interface FinancialPeriod { _id: string; periodLabel: string; year: number; quarter?: number; revenue?: number; cogs?: number; grossProfit?: number; ebitda?: number; netIncome?: number; operatingCashFlow?: number; capex?: number; freeCashFlow?: number; totalDebt?: number; cash?: number; accountsReceivable?: number; }
interface CalculatedMetrics { periodLabel: string; revenueGrowth?: number; grossMargin?: number; ebitdaMargin?: number; ebitMargin?: number; netProfitMargin?: number; netDebt?: number; netDebtToEbitda?: number; freeCashFlow?: number; receivablesGrowth?: number; }
interface Finding { _id: string; title: string; severity: string; status: string; category: string; period?: string; explanation: string; recommendedQuestion: string; analystNote?: string; source: string; }
interface Scenario { _id: string; name: string; type: string; targetEbitda: number; evMultiple: number; existingDebt: number; cash: number; annualCostSavings: number; annualRevenueSynergies: number; implementationCosts: number; synergiesTimeToRealize: number; enterpriseValue: number; equityValue: number; netDebt: number; totalSynergies: number; synergyPaybackPeriod?: number; notes?: string; }
interface Competitor { _id: string; name: string; isTarget: boolean; industry?: string; businessModel?: string; strengths?: string[]; weaknesses?: string[]; differentiators?: string[]; products?: string[]; customerSegments?: string[]; }
interface RiskItem { _id: string; title: string; category: string; severity: string; likelihood: string; status: string; evidence?: string; mitigation?: string; riskOwner?: string; }
interface Document { _id: string; originalName: string; documentType: string; status: string; size: number; createdAt: string; }
interface ChatMsg { _id: string; role: string; content: string; createdAt: string; }
interface Report { _id: string; title: string; status: string; createdAt: string; metadata: { periodsAnalyzed: string[]; findingsCount: number; risksCount: number; }; }

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart2 },
  { id: 'financials', label: 'Financials', icon: BarChart2 },
  { id: 'market', label: 'Market', icon: Globe },
  { id: 'synergies', label: 'Synergies', icon: Calculator },
  { id: 'risks', label: 'Risks', icon: ShieldAlert },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'chat', label: 'Ask DealScope', icon: MessageSquare },
];

const DealDetailPage: React.FC = () => {
  const { dealId } = useParams<{ dealId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [deal, setDeal] = useState<Deal | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [periods, setPeriods] = useState<FinancialPeriod[]>([]);
  const [metrics, setMetrics] = useState<CalculatedMetrics[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [aiCommentary, setAiCommentary] = useState<{ summary: string; trends: string[]; concerns: string[]; positives: string[] } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [scenarioModal, setScenarioModal] = useState(false);
  const [scenarioForm, setScenarioForm] = useState({
    name: 'Base Case', type: 'base', targetEbitda: 0, evMultiple: 10,
    existingDebt: 0, cash: 0, annualCostSavings: 0, annualRevenueSynergies: 0,
    implementationCosts: 0, synergiesTimeToRealize: 3, taxRate: 25, discountRate: 10, notes: '',
  });

  const load = useCallback(async () => {
    if (!dealId) return;
    try {
      const [dealR, docsR, reportsR] = await Promise.all([
        api.get(`/deals/${dealId}`),
        api.get(`/deals/${dealId}/documents`),
        api.get(`/deals/${dealId}/reports`),
      ]);
      setDeal(dealR.data.data);
      setDocuments(docsR.data.data ?? []);
      setReports(reportsR.data.data ?? []);
    } catch {
      toast('Failed to load deal', 'error');
      navigate('/deals');
    }
  }, [dealId]);

  const loadFinancials = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/financials`);
    setPeriods(r.data.data.periods ?? []);
    setMetrics(r.data.data.metrics ?? []);
  }, [dealId]);

  const loadFindings = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/findings`);
    setFindings(r.data.data ?? []);
  }, [dealId]);

  const loadScenarios = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/scenarios`);
    setScenarios(r.data.data ?? []);
  }, [dealId]);

  const loadCompetitors = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/competitors`);
    setCompetitors(r.data.data ?? []);
  }, [dealId]);

  const loadRisks = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/risks`);
    setRisks(r.data.data ?? []);
  }, [dealId]);

  const loadChat = useCallback(async () => {
    if (!dealId) return;
    const r = await api.get(`/deals/${dealId}/ai/chat`);
    setChatMessages(r.data.data ?? []);
  }, [dealId]);

  useEffect(() => {
    load();
    loadFinancials();
    loadFindings();
    loadScenarios();
    loadCompetitors();
    loadRisks();
    loadChat();
  }, [dealId]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      await api.post(`/deals/${dealId}/financials/analyze`);
      await loadFindings();
      toast('Analysis complete — findings updated', 'success');
    } catch {
      toast('Analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpload = async (file: File) => {
    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/deals/${dealId}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await load();
      toast('Document uploaded', 'success');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Upload failed';
      toast(msg, 'error');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      await api.delete(`/documents/${docId}`);
      await load();
      toast('Document deleted', 'success');
    } catch { toast('Failed to delete', 'error'); }
  };

  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      await api.post(`/deals/${dealId}/reports`);
      const r = await api.get(`/deals/${dealId}/reports`);
      setReports(r.data.data ?? []);
      toast('Report generated', 'success');
      setTab('reports');
    } catch { toast('Report generation failed', 'error'); } finally { setGeneratingReport(false); }
  };

  const handleAiCommentary = async () => {
    setLoadingAi(true);
    try {
      const r = await api.post(`/deals/${dealId}/ai/commentary`);
      setAiCommentary(r.data.data);
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      toast(code === 'AI_NOT_CONFIGURED' ? 'AI not configured — add OPENAI_API_KEY to server .env' : 'AI request failed', 'error');
    } finally { setLoadingAi(false); }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatLoading(true);
    try {
      await api.post(`/deals/${dealId}/ai/chat`, { message: msg });
      await loadChat();
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      toast(code === 'AI_NOT_CONFIGURED' ? 'AI not configured — add OPENAI_API_KEY to server .env' : 'Chat failed', 'error');
    } finally { setChatLoading(false); }
  };

  const handleUpdateFinding = async (id: string, update: Record<string, string>) => {
    try {
      await api.patch(`/deals/${dealId}/findings/${id}`, update);
      await loadFindings();
    } catch { toast('Failed to update finding', 'error'); }
  };

  const handleSaveScenario = async () => {
    try {
      await api.post(`/deals/${dealId}/scenarios`, scenarioForm);
      await loadScenarios();
      setScenarioModal(false);
      toast('Scenario saved', 'success');
    } catch { toast('Failed to save scenario', 'error'); }
  };

  const handleDeleteScenario = async (id: string) => {
    try {
      await api.delete(`/deals/${dealId}/scenarios/${id}`);
      await loadScenarios();
    } catch { toast('Failed to delete scenario', 'error'); }
  };

  const chartData = metrics.map((m, i) => ({
    period: m.periodLabel,
    revenue: periods[i]?.revenue,
    ebitda: periods[i]?.ebitda,
    grossMargin: m.grossMargin,
    ebitdaMargin: m.ebitdaMargin,
    netProfitMargin: m.netProfitMargin,
    operatingCashFlow: periods[i]?.operatingCashFlow,
    netIncome: periods[i]?.netIncome,
    netDebt: m.netDebt,
    netDebtToEbitda: m.netDebtToEbitda,
    freeCashFlow: m.freeCashFlow,
    revenueGrowth: m.revenueGrowth,
    receivablesGrowth: m.receivablesGrowth,
  }));

  if (!deal) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  const currency = deal.currency || 'USD';

  return (
    <div>
      {/* Deal header */}
      <div style={{ marginBottom: 24 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/deals')} style={{ marginBottom: 12 }}>
          <ArrowLeft size={13} /> Back to Deals
        </button>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 500, color: 'var(--text-primary)' }}>
                {deal.name}
              </h1>
              <DealStatusBadge status={deal.status} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{deal.acquirer}</strong>
              <span style={{ margin: '0 8px', color: 'var(--border-strong)' }}>→</span>
              <strong style={{ color: 'var(--text-primary)' }}>{deal.target}</strong>
              <span style={{ margin: '0 8px', color: 'var(--text-tertiary)' }}>·</span>
              {deal.industry}
              {deal.geography && <><span style={{ margin: '0 8px', color: 'var(--text-tertiary)' }}>·</span>{deal.geography}</>}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button className="btn btn-secondary btn-sm" onClick={handleGenerateReport} disabled={generatingReport}>
              {generatingReport ? <span className="spinner" /> : <><FileText size={13} /> Generate Report</>}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: 24 }}>
        {TABS.map(({ id, label }) => (
          <button key={id} className={`tab-item${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ── */}
      {tab === 'overview' && (
        <div>
          {deal.thesis && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-header"><div className="section-title">Deal Thesis</div></div>
              <div className="card-body"><p className="body-text">{deal.thesis}</p></div>
            </div>
          )}

          <div className="grid-2" style={{ gap: 20, marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div className="section-title">Key Findings</div>
                <span className="badge badge-high">{findings.filter(f => f.status === 'open').length} open</span>
              </div>
              <div>
                {findings.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                    Run analysis to detect findings
                  </div>
                ) : findings.slice(0, 4).map(f => (
                  <div key={f._id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <SeverityBadge severity={f.severity}>{f.severity}</SeverityBadge>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{f.title}</span>
                  </div>
                ))}
                {findings.length > 0 && (
                  <div style={{ padding: '10px 20px' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab('financials')}>
                      View all findings →
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="section-title">Deal Metrics</div>
              </div>
              <div style={{ padding: '16px 20px' }}>
                {[
                  { label: 'Target', value: deal.target },
                  { label: 'Acquirer', value: deal.acquirer },
                  { label: 'Industry', value: deal.industry },
                  { label: 'Geography', value: deal.geography || '—' },
                  { label: 'Currency', value: deal.currency },
                  { label: 'Target Close', value: deal.targetTransactionDate ? formatDate(deal.targetTransactionDate) : '—' },
                  { label: 'Periods', value: `${periods.length} financial period${periods.length !== 1 ? 's' : ''}` },
                  { label: 'Scenarios', value: `${scenarios.length} scenario${scenarios.length !== 1 ? 's' : ''}` },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                    <span className="muted">{label}</span>
                    <span style={{ fontWeight: 500 }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Summary charts */}
          {chartData.length > 0 && (
            <div className="grid-2" style={{ gap: 20 }}>
              <RevenueEbitdaChart data={chartData} currency={currency} />
              <MarginChart data={chartData} />
            </div>
          )}
        </div>
      )}

      {/* ── Financials Tab ── */}
      {tab === 'financials' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h2 className="section-title">Financial Analysis</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                {periods.length} period{periods.length !== 1 ? 's' : ''} · All figures in {currency} thousands
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={handleAnalyze} disabled={analyzing || periods.length === 0}>
                {analyzing ? <span className="spinner" /> : <><RefreshCw size={13} /> Run Analysis</>}
              </button>
              {!loadingAi && periods.length > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={handleAiCommentary} disabled={loadingAi}>
                  {loadingAi ? <span className="spinner" /> : <><BrainCircuit size={13} /> AI Commentary</>}
                </button>
              )}
            </div>
          </div>

          {periods.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <BarChart2 size={36} className="empty-state-icon" />
                <p className="empty-state-title">No financial data</p>
                <p className="empty-state-text">Upload a CSV or Excel file, or import data via the Documents tab, then run analysis.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Financial table */}
              <div className="card" style={{ marginBottom: 20, overflowX: 'auto' }}>
                <div className="card-header"><div className="section-title">Financial Summary</div></div>
                <table className="fin-table" style={{ minWidth: 600 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Line Item</th>
                      {periods.map(p => <th key={p._id}>{p.periodLabel}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Revenue', key: 'revenue' },
                      { label: 'Gross Profit', key: 'grossProfit' },
                      { label: 'EBITDA', key: 'ebitda' },
                      { label: 'Net Income', key: 'netIncome' },
                      { label: 'Op. Cash Flow', key: 'operatingCashFlow' },
                      { label: 'Free Cash Flow', key: 'freeCashFlow' },
                      { label: 'Total Debt', key: 'totalDebt' },
                      { label: 'Cash', key: 'cash' },
                    ].map(({ label, key }) => (
                      <tr key={key}>
                        <td>{label}</td>
                        {periods.map(p => {
                          const v = p[key as keyof FinancialPeriod] as number | undefined;
                          return (
                            <td key={p._id} className={v != null && v < 0 ? 'negative' : ''}>
                              {formatCurrency(v, currency)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Calculated metrics */}
              <div className="card" style={{ marginBottom: 20, overflowX: 'auto' }}>
                <div className="card-header"><div className="section-title">Calculated Metrics</div>
                  <span className="ai-notice">Deterministic calculations</span>
                </div>
                <table className="fin-table" style={{ minWidth: 600 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Metric</th>
                      {metrics.map(m => <th key={m.periodLabel}>{m.periodLabel}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Revenue Growth', key: 'revenueGrowth', fmt: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%` },
                      { label: 'Gross Margin', key: 'grossMargin', fmt: (v: number) => `${v.toFixed(1)}%` },
                      { label: 'EBITDA Margin', key: 'ebitdaMargin', fmt: (v: number) => `${v.toFixed(1)}%` },
                      { label: 'Net Profit Margin', key: 'netProfitMargin', fmt: (v: number) => `${v.toFixed(1)}%` },
                      { label: 'Net Debt', key: 'netDebt', fmt: (v: number) => formatCurrency(v, currency) },
                      { label: 'Net Debt / EBITDA', key: 'netDebtToEbitda', fmt: (v: number) => `${v.toFixed(1)}x` },
                      { label: 'Free Cash Flow', key: 'freeCashFlow', fmt: (v: number) => formatCurrency(v, currency) },
                    ].map(({ label, key, fmt }) => (
                      <tr key={key}>
                        <td>{label}</td>
                        {metrics.map(m => {
                          const v = m[key as keyof CalculatedMetrics] as number | undefined;
                          return <td key={m.periodLabel} className={v != null && v < 0 ? 'negative' : ''}>{v != null ? fmt(v) : '—'}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* AI Commentary */}
              {aiCommentary && (
                <div className="card" style={{ marginBottom: 20 }}>
                  <div className="card-header">
                    <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <BrainCircuit size={14} style={{ color: 'var(--accent-green)' }} />
                      AI Financial Commentary
                    </div>
                    <span className="ai-notice"><BrainCircuit size={10} /> AI-generated interpretation</span>
                  </div>
                  <div className="card-body">
                    <p className="body-text" style={{ marginBottom: 16 }}>{aiCommentary.summary}</p>
                    <div className="grid-3" style={{ gap: 16 }}>
                      {[
                        { title: 'Key Trends', items: aiCommentary.trends, color: 'var(--accent-blue)' },
                        { title: 'Concerns', items: aiCommentary.concerns, color: 'var(--accent-red)' },
                        { title: 'Positives', items: aiCommentary.positives, color: 'var(--accent-green-light)' },
                      ].map(({ title, items, color }) => (
                        <div key={title}>
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: 8 }}>{title}</div>
                          <ul style={{ paddingLeft: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
                            {items.map((item, i) => (
                              <li key={i} style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                                <span style={{ color }}>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div className="alert alert-info" style={{ marginTop: 16, fontSize: 11.5 }}>
                      <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                      This commentary is AI-generated analytical interpretation based on provided data. It does not constitute verified financial facts.
                    </div>
                  </div>
                </div>
              )}

              {/* Charts */}
              <div className="grid-2" style={{ gap: 20, marginBottom: 20 }}>
                <RevenueEbitdaChart data={chartData} currency={currency} />
                <MarginChart data={chartData} />
                <CashFlowQualityChart data={chartData} currency={currency} />
                <LeverageChart data={chartData} currency={currency} />
                <ReceivablesChart data={chartData} />
                <FreeCashFlowChart data={chartData} currency={currency} />
              </div>
            </>
          )}

          {/* Findings */}
          <div className="section">
            <div className="section-header">
              <h2 className="section-title">Red Flags & Findings</h2>
              <button className="btn btn-secondary btn-sm" onClick={handleAnalyze} disabled={analyzing}>
                {analyzing ? <span className="spinner" /> : <RefreshCw size={12} />} Re-run
              </button>
            </div>
            {findings.length === 0 ? (
              <div className="card">
                <div className="empty-state" style={{ padding: '32px' }}>
                  <CheckCircle size={32} className="empty-state-icon" />
                  <p className="empty-state-title">No findings</p>
                  <p className="empty-state-text">Run analysis to detect financial red flags and risk indicators.</p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {findings.map(f => (
                  <div key={f._id} className="card" style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
                      <SeverityBadge severity={f.severity}>{f.severity}</SeverityBadge>
                      <StatusBadge status={f.status}>{f.status}</StatusBadge>
                      <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{f.title}</span>
                      {f.period && <span style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>{f.period}</span>}
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.55 }}>{f.explanation}</p>
                    <div style={{ padding: '10px 14px', background: 'var(--accent-amber-pale)', borderRadius: 'var(--radius-sm)', fontSize: 12.5, color: 'var(--accent-amber)', marginBottom: 10 }}>
                      <strong>Follow-up:</strong> {f.recommendedQuestion}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        className="form-input"
                        style={{ width: 'auto', fontSize: 12, padding: '4px 8px' }}
                        value={f.status}
                        onChange={e => handleUpdateFinding(f._id, { status: e.target.value })}
                      >
                        <option value="open">Open</option>
                        <option value="investigating">Investigating</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                        {f.source === 'automated' ? 'Detected by rule engine' : f.source === 'ai' ? 'AI-identified' : 'Manually added'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Market Tab ── */}
      {tab === 'market' && (
        <div>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <h2 className="section-title">Competitive Intelligence</h2>
          </div>
          {competitors.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <Globe size={32} className="empty-state-icon" />
                <p className="empty-state-title">No competitor profiles</p>
                <p className="empty-state-text">Navigate to Market Intelligence to add competitor profiles for this deal.</p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {competitors.map(c => (
                <div key={c._id} className="card">
                  <div className="card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="section-title">{c.name}</span>
                      {c.isTarget && <span className="badge badge-info">Target</span>}
                    </div>
                    {c.industry && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.industry}</span>}
                  </div>
                  <div className="card-body">
                    {c.businessModel && (
                      <div style={{ marginBottom: 12 }}>
                        <div className="label" style={{ marginBottom: 4 }}>Business Model</div>
                        <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>{c.businessModel}</p>
                      </div>
                    )}
                    <div className="grid-2" style={{ gap: 16 }}>
                      {c.strengths && c.strengths.length > 0 && (
                        <div>
                          <div className="label" style={{ marginBottom: 6, color: 'var(--accent-green-light)' }}>Strengths</div>
                          <ul style={{ paddingLeft: 14 }}>
                            {c.strengths.map((s, i) => <li key={i} style={{ fontSize: 13, marginBottom: 4 }}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {c.weaknesses && c.weaknesses.length > 0 && (
                        <div>
                          <div className="label" style={{ marginBottom: 6, color: 'var(--accent-red)' }}>Weaknesses</div>
                          <ul style={{ paddingLeft: 14 }}>
                            {c.weaknesses.map((w, i) => <li key={i} style={{ fontSize: 13, marginBottom: 4 }}>{w}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Synergies Tab ── */}
      {tab === 'synergies' && (
        <div>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <h2 className="section-title">Valuation & Synergy Scenarios</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setScenarioModal(true)}>
              <Plus size={13} /> New Scenario
            </button>
          </div>

          {scenarios.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <Calculator size={32} className="empty-state-icon" />
                <p className="empty-state-title">No scenarios yet</p>
                <p className="empty-state-text">Model downside, base, and upside valuation scenarios with synergy assumptions.</p>
                <button className="btn btn-primary btn-sm" onClick={() => setScenarioModal(true)}><Plus size={13} /> New Scenario</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {scenarios.map(s => (
                <div key={s._id} className="card">
                  <div className="card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="section-title">{s.name}</span>
                      <span className={`badge ${s.type === 'upside' ? 'badge-resolved' : s.type === 'downside' ? 'badge-high' : 'badge-info'}`}>
                        {s.type}
                      </span>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-red)' }} onClick={() => handleDeleteScenario(s._id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="metric-grid" style={{ marginBottom: 16 }}>
                      {[
                        { label: 'Enterprise Value', value: formatCurrency(s.enterpriseValue, currency) },
                        { label: 'Equity Value', value: formatCurrency(s.equityValue, currency) },
                        { label: 'Entry Multiple', value: `${s.evMultiple}x EBITDA` },
                        { label: 'Net Debt', value: formatCurrency(s.netDebt, currency) },
                        { label: 'Annual Synergies', value: formatCurrency(s.totalSynergies, currency) },
                        { label: 'Payback Period', value: s.synergyPaybackPeriod ? `${s.synergyPaybackPeriod.toFixed(1)} yrs` : '—' },
                      ].map(({ label, value }) => (
                        <div key={label} className="metric-tile">
                          <div className="metric-label">{label}</div>
                          <div className="metric-value num" style={{ fontSize: 17 }}>{value}</div>
                        </div>
                      ))}
                    </div>
                    <div className="grid-2" style={{ gap: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      <div>Target EBITDA: <strong>{formatCurrency(s.targetEbitda, currency)}</strong></div>
                      <div>Cost Savings: <strong>{formatCurrency(s.annualCostSavings, currency)}/yr</strong></div>
                      <div>Revenue Synergies: <strong>{formatCurrency(s.annualRevenueSynergies, currency)}/yr</strong></div>
                      <div>Implementation: <strong>{formatCurrency(s.implementationCosts, currency)}</strong></div>
                    </div>
                    {s.notes && <p style={{ marginTop: 12, fontSize: 12.5, color: 'var(--text-secondary)', borderTop: '1px solid var(--border-light)', paddingTop: 10 }}>{s.notes}</p>}
                  </div>
                </div>
              ))}

              {/* Sensitivity table */}
              {scenarios.length > 0 && (
                <div className="card">
                  <div className="card-header"><div className="section-title">EV Sensitivity — EBITDA Multiple vs. EBITDA</div></div>
                  <div className="card-body" style={{ overflowX: 'auto' }}>
                    {(() => {
                      const base = scenarios.find(s => s.type === 'base') || scenarios[0];
                      const multiples = [base.evMultiple - 2, base.evMultiple - 1, base.evMultiple, base.evMultiple + 1, base.evMultiple + 2];
                      const ebitdas = [base.targetEbitda * 0.8, base.targetEbitda * 0.9, base.targetEbitda, base.targetEbitda * 1.1, base.targetEbitda * 1.2];
                      return (
                        <table className="sensitivity-table">
                          <thead>
                            <tr>
                              <th>EV Multiple / EBITDA</th>
                              {ebitdas.map(e => <th key={e}>{formatCurrency(e, currency)}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {multiples.map(m => (
                              <tr key={m}>
                                <th>{m.toFixed(1)}x</th>
                                {ebitdas.map(e => {
                                  const ev = e * m;
                                  const isBase = Math.abs(m - base.evMultiple) < 0.1 && Math.abs(e - base.targetEbitda) < 0.1;
                                  return <td key={e} className={isBase ? 'sensitivity-base' : m > base.evMultiple ? 'sensitivity-upside' : 'sensitivity-downside'}>{formatCurrency(ev, currency)}</td>;
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    })()}
                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 10 }}>Enterprise Value = EBITDA × Multiple. Highlighted cell = base scenario.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* New Scenario Modal */}
          <Modal isOpen={scenarioModal} onClose={() => setScenarioModal(false)} title="New Valuation Scenario" size="lg"
            footer={<>
              <button className="btn btn-secondary" onClick={() => setScenarioModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveScenario}>Save Scenario</button>
            </>}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Scenario Name</label>
                  <input className="form-input" value={scenarioForm.name} onChange={e => setScenarioForm(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-input" value={scenarioForm.type} onChange={e => setScenarioForm(p => ({ ...p, type: e.target.value }))}>
                    <option value="base">Base Case</option>
                    <option value="downside">Downside</option>
                    <option value="upside">Upside</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Target EBITDA ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.targetEbitda} onChange={e => setScenarioForm(p => ({ ...p, targetEbitda: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">EV / EBITDA Multiple</label>
                  <input className="form-input" type="number" step="0.5" value={scenarioForm.evMultiple} onChange={e => setScenarioForm(p => ({ ...p, evMultiple: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Existing Debt ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.existingDebt} onChange={e => setScenarioForm(p => ({ ...p, existingDebt: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cash ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.cash} onChange={e => setScenarioForm(p => ({ ...p, cash: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Annual Cost Savings ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.annualCostSavings} onChange={e => setScenarioForm(p => ({ ...p, annualCostSavings: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Revenue Synergies ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.annualRevenueSynergies} onChange={e => setScenarioForm(p => ({ ...p, annualRevenueSynergies: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Implementation Costs ({currency} 000s)</label>
                  <input className="form-input" type="number" value={scenarioForm.implementationCosts} onChange={e => setScenarioForm(p => ({ ...p, implementationCosts: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Time to Realize Synergies (years)</label>
                  <input className="form-input" type="number" step="0.5" value={scenarioForm.synergiesTimeToRealize} onChange={e => setScenarioForm(p => ({ ...p, synergiesTimeToRealize: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Tax Rate (%)</label>
                  <input className="form-input" type="number" value={scenarioForm.taxRate} onChange={e => setScenarioForm(p => ({ ...p, taxRate: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount Rate (%)</label>
                  <input className="form-input" type="number" value={scenarioForm.discountRate} onChange={e => setScenarioForm(p => ({ ...p, discountRate: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={scenarioForm.notes} onChange={e => setScenarioForm(p => ({ ...p, notes: e.target.value }))} placeholder="Key assumptions and caveats…" />
              </div>
              <div className="alert alert-info" style={{ fontSize: 12 }}>
                <AlertTriangle size={12} />
                Valuation scenarios are based on user-provided assumptions. They are not investment recommendations.
              </div>
            </div>
          </Modal>
        </div>
      )}

      {/* ── Risks Tab ── */}
      {tab === 'risks' && (
        <div>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <h2 className="section-title">Risk Register</h2>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {risks.filter(r => r.status === 'open').length} open of {risks.length} total
            </span>
          </div>
          {risks.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <ShieldAlert size={32} className="empty-state-icon" />
                <p className="empty-state-title">No risks registered</p>
                <p className="empty-state-text">Run financial analysis to auto-detect risk indicators, or navigate to Risk Register to add manually.</p>
              </div>
            </div>
          ) : (
            <div className="card" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Risk</th><th>Category</th><th>Severity</th><th>Likelihood</th><th>Status</th><th>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map(r => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: 500, maxWidth: 280 }}>{r.title}</td>
                      <td><span style={{ textTransform: 'capitalize', fontSize: 12 }}>{r.category}</span></td>
                      <td><SeverityBadge severity={r.severity}>{r.severity}</SeverityBadge></td>
                      <td style={{ fontSize: 12 }}>{r.likelihood.replace('_', ' ')}</td>
                      <td><StatusBadge status={r.status}>{r.status}</StatusBadge></td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{r.riskOwner || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Documents Tab ── */}
      {tab === 'documents' && (
        <div>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <h2 className="section-title">Documents</h2>
          </div>
          <div style={{ marginBottom: 20 }}>
            <FileUpload onUpload={handleUpload} uploading={uploadLoading} />
          </div>
          {documents.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <Upload size={32} className="empty-state-icon" />
                <p className="empty-state-title">No documents</p>
                <p className="empty-state-text">Upload financial statements, information memoranda, or other deal documents.</p>
              </div>
            </div>
          ) : (
            <div className="card">
              <table className="data-table">
                <thead>
                  <tr><th>Document</th><th>Type</th><th>Size</th><th>Status</th><th>Uploaded</th><th></th></tr>
                </thead>
                <tbody>
                  {documents.map(doc => (
                    <tr key={doc._id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileTypeIcon type={doc.documentType} />
                        <span style={{ fontWeight: 500, fontSize: 13 }}>{doc.originalName}</span>
                      </td>
                      <td><span style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{doc.documentType}</span></td>
                      <td style={{ fontSize: 12 }}>{(doc.size / 1024).toFixed(0)} KB</td>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <DocStatusIcon status={doc.status} />
                        <span style={{ fontSize: 12 }}>{doc.status}</span>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatRelativeDate(doc.createdAt)}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-red)' }} onClick={() => handleDeleteDoc(doc._id)}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Reports Tab ── */}
      {tab === 'reports' && (
        <div>
          <div className="section-header" style={{ marginBottom: 20 }}>
            <h2 className="section-title">Generated Reports</h2>
            <button className="btn btn-primary btn-sm" onClick={handleGenerateReport} disabled={generatingReport}>
              {generatingReport ? <span className="spinner" /> : <><FileText size={13} /> Generate Report</>}
            </button>
          </div>
          {reports.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <FileText size={32} className="empty-state-icon" />
                <p className="empty-state-title">No reports yet</p>
                <p className="empty-state-text">Generate a comprehensive due diligence report from your analysis data.</p>
                <button className="btn btn-primary btn-sm" onClick={handleGenerateReport}><FileText size={13} /> Generate Report</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {reports.map(r => (
                <div key={r._id} className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{r.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {r.metadata.periodsAnalyzed.length} periods · {r.metadata.findingsCount} findings · {r.metadata.risksCount} risks
                        · Generated {formatRelativeDate(r.createdAt)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/reports/${r._id}`)}
                      >
                        <FileText size={13} /> View Report
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Chat Tab ── */}
      {tab === 'chat' && (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 220px)' }}>
          <div style={{ marginBottom: 16 }}>
            <h2 className="section-title">Ask DealScope</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
              Ask questions about this deal, its financials, risks, and competitive landscape.
            </p>
            <div className="alert alert-info" style={{ marginTop: 10, fontSize: 12 }}>
              <BrainCircuit size={12} style={{ flexShrink: 0 }} />
              Requires an OpenAI API key. Responses are AI-generated and should be verified against source data.
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 300 }}>
            {chatMessages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-tertiary)', fontSize: 13 }}>
                <MessageSquare size={28} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                <p>Ask anything about this deal.</p>
                <p style={{ marginTop: 6 }}>e.g. "What are the main financial risks?" or "Summarize the competitive position"</p>
              </div>
            )}
            {chatMessages.map(msg => (
              <div key={msg._id} style={{
                display: 'flex',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}>
                <div style={{
                  maxWidth: '80%',
                  padding: '10px 14px',
                  borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                  background: msg.role === 'user' ? 'var(--accent-green)' : 'var(--bg-main)',
                  color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--border-light)',
                  fontSize: 13,
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: '10px 14px', background: 'var(--bg-main)', borderRadius: 8, border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Loader size={13} style={{ color: 'var(--accent-green)', animation: 'spin 1s linear infinite' }} />
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Thinking…</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <input
              className="form-input"
              style={{ flex: 1 }}
              placeholder="Ask about this deal…"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat(); } }}
              disabled={chatLoading}
            />
            <button className="btn btn-primary" onClick={handleSendChat} disabled={chatLoading || !chatInput.trim()}>
              {chatLoading ? <span className="spinner" /> : 'Send'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DealDetailPage;
