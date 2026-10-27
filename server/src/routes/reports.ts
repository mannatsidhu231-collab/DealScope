import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Deal } from '../models/Deal';
import { FinancialPeriod } from '../models/FinancialPeriod';
import { Finding } from '../models/Finding';
import { RiskItem } from '../models/RiskItem';
import { Scenario } from '../models/Scenario';
import { Competitor } from '../models/Competitor';
import { GeneratedReport } from '../models/GeneratedReport';
import { calculateMetrics } from '../services/financialEngine';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const verifyDeal = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

const formatNumber = (n: number | undefined, currency = 'USD'): string => {
  if (n == null) return 'N/A';
  return `${currency} ${(n / 1_000_000).toFixed(1)}M`;
};

// POST /api/deals/:dealId/reports
router.post('/:dealId/reports', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const [periods, findings, risks, scenarios, competitors] = await Promise.all([
      FinancialPeriod.find({ deal: deal._id }).sort({ year: 1, quarter: 1 }),
      Finding.find({ deal: deal._id }).sort('-severity'),
      RiskItem.find({ deal: deal._id }).sort('-severity'),
      Scenario.find({ deal: deal._id }),
      Competitor.find({ deal: deal._id }),
    ]);

    const metrics = calculateMetrics(periods);

    const reportTitle = `${deal.name} — Due Diligence Report`;
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    const sections = [
      {
        title: '1. Deal Overview',
        order: 1,
        content: `**Deal Name:** ${deal.name}
**Acquirer:** ${deal.acquirer}
**Target:** ${deal.target}
**Industry:** ${deal.industry}
**Geography:** ${deal.geography || 'Not specified'}
**Status:** ${deal.status.replace('_', ' ').toUpperCase()}
**Report Date:** ${date}
**Currency:** ${deal.currency}

**Deal Thesis:**
${deal.thesis || 'No thesis provided.'}`,
      },
      {
        title: '2. Executive Summary',
        order: 2,
        content: `This report presents an analysis of the proposed acquisition of ${deal.target} by ${deal.acquirer}.

**Periods Analyzed:** ${periods.length > 0 ? `${periods[0].periodLabel} to ${periods[periods.length - 1].periodLabel}` : 'No financial data provided'}
**Financial Findings:** ${findings.length} findings detected (${findings.filter(f => f.severity === 'high' || f.severity === 'critical').length} high/critical severity)
**Risks Identified:** ${risks.length} risks (${risks.filter(r => r.severity === 'high' || r.severity === 'critical').length} high/critical)
**Valuation Scenarios:** ${scenarios.length} scenarios modeled
**Competitors Profiled:** ${competitors.length}

> **Important Disclaimer:** This report is based on data provided by the analyst and should not be construed as investment advice. All financial figures are sourced from user-provided data. AI-generated commentary, where present, is clearly labeled as analytical interpretation rather than verified fact.`,
      },
      {
        title: '3. Financial Performance',
        order: 3,
        content: periods.length === 0
          ? 'No financial data has been imported for this deal.'
          : periods.map(p => `**${p.periodLabel}**
- Revenue: ${formatNumber(p.revenue, deal.currency)}
- Gross Profit: ${formatNumber(p.grossProfit ?? (p.revenue != null && p.cogs != null ? p.revenue - p.cogs : undefined), deal.currency)}
- EBITDA: ${formatNumber(p.ebitda, deal.currency)}
- Net Income: ${formatNumber(p.netIncome, deal.currency)}
- Operating Cash Flow: ${formatNumber(p.operatingCashFlow, deal.currency)}
- Free Cash Flow: ${formatNumber(p.freeCashFlow, deal.currency)}
- Total Debt: ${formatNumber(p.totalDebt, deal.currency)}
- Cash: ${formatNumber(p.cash, deal.currency)}`).join('\n\n'),
      },
      {
        title: '4. Key Financial Trends',
        order: 4,
        content: metrics.length === 0
          ? 'Insufficient data for trend analysis.'
          : metrics.map(m => `**${m.periodLabel}**
- Revenue Growth: ${m.revenueGrowth != null ? `${m.revenueGrowth.toFixed(1)}%` : 'N/A'}
- Gross Margin: ${m.grossMargin != null ? `${m.grossMargin.toFixed(1)}%` : 'N/A'}
- EBITDA Margin: ${m.ebitdaMargin != null ? `${m.ebitdaMargin.toFixed(1)}%` : 'N/A'}
- Net Profit Margin: ${m.netProfitMargin != null ? `${m.netProfitMargin.toFixed(1)}%` : 'N/A'}
- Net Debt: ${m.netDebt != null ? formatNumber(m.netDebt, deal.currency) : 'N/A'}
- Net Debt/EBITDA: ${m.netDebtToEbitda != null ? `${m.netDebtToEbitda.toFixed(1)}x` : 'N/A'}
- Free Cash Flow: ${m.freeCashFlow != null ? formatNumber(m.freeCashFlow, deal.currency) : 'N/A'}`).join('\n\n'),
      },
      {
        title: '5. Red Flags and Findings',
        order: 5,
        content: findings.length === 0
          ? 'No findings detected. Ensure financial data has been analyzed.'
          : findings.map(f => `**${f.title}** [${f.severity.toUpperCase()}] — ${f.status.toUpperCase()}
- Category: ${f.category}
- Period: ${f.period || 'Multiple'}
- Detection Rule: ${f.rule}
- Explanation: ${f.explanation}
- Recommended Question: ${f.recommendedQuestion}
- Analyst Note: ${f.analystNote || 'None'}`).join('\n\n'),
      },
      {
        title: '6. Valuation Scenarios',
        order: 6,
        content: scenarios.length === 0
          ? 'No valuation scenarios have been modeled.'
          : scenarios.map(s => `**${s.name}** (${s.type.toUpperCase()})
- Target EBITDA: ${formatNumber(s.targetEbitda, deal.currency)}
- EV/EBITDA Multiple: ${s.evMultiple}x
- Implied Enterprise Value: ${formatNumber(s.enterpriseValue, deal.currency)}
- Net Debt: ${formatNumber(s.netDebt, deal.currency)}
- Implied Equity Value: ${formatNumber(s.equityValue, deal.currency)}
- Annual Synergies: ${formatNumber(s.totalSynergies, deal.currency)}
- Implementation Costs: ${formatNumber(s.implementationCosts, deal.currency)}
- Payback Period: ${s.synergyPaybackPeriod != null ? `${s.synergyPaybackPeriod.toFixed(1)} years` : 'N/A'}
${s.notes ? `- Notes: ${s.notes}` : ''}`).join('\n\n'),
      },
      {
        title: '7. Competitive Landscape',
        order: 7,
        content: competitors.length === 0
          ? 'No competitor profiles have been added.'
          : competitors.map(c => `**${c.name}**${c.isTarget ? ' (Target)' : ''}
- Industry: ${c.industry || 'N/A'}
- Business Model: ${c.businessModel || 'N/A'}
- Strengths: ${c.strengths?.join('; ') || 'Not specified'}
- Weaknesses: ${c.weaknesses?.join('; ') || 'Not specified'}
- Key Differentiators: ${c.differentiators?.join('; ') || 'Not specified'}`).join('\n\n'),
      },
      {
        title: '8. Risk Register',
        order: 8,
        content: risks.length === 0
          ? 'No risks have been registered.'
          : risks.map(r => `**${r.title}** [${r.severity.toUpperCase()}]
- Category: ${r.category}
- Likelihood: ${r.likelihood.replace('_', ' ')}
- Status: ${r.status}
- Evidence: ${r.evidence || 'Not provided'}
- Mitigation: ${r.mitigation || 'Not defined'}
- Owner: ${r.riskOwner || 'Unassigned'}`).join('\n\n'),
      },
      {
        title: '9. Methodology and Limitations',
        order: 9,
        content: `**Data Sources:**
- Financial data provided by analyst via manual entry or CSV/Excel import
- Competitor profiles entered manually
- Red-flag analysis performed by deterministic rule-based engine

**Calculation Methodology:**
- All financial ratios are calculated using standard formulas
- Revenue growth: ((Current - Prior) / |Prior|) × 100
- Margin calculations: (Line Item / Revenue) × 100
- Net Debt: Total Debt - Cash & Equivalents
- Enterprise Value: EBITDA × EV Multiple
- Equity Value: Enterprise Value - Net Debt

**Important Limitations:**
- This analysis is based solely on data provided and should not be treated as a complete due diligence
- Financial figures have not been independently verified
- AI-generated commentary represents analytical interpretation only
- Market conditions, undisclosed liabilities, and operational factors are not captured
- All valuation assumptions are user-defined and carry inherent uncertainty

**Report Generated:** ${date}`,
      },
    ];

    const report = await GeneratedReport.create({
      deal: deal._id,
      owner: req.user!._id,
      title: reportTitle,
      type: 'full_due_diligence',
      status: 'ready',
      sections,
      metadata: {
        periodsAnalyzed: periods.map(p => p.periodLabel),
        findingsCount: findings.length,
        risksCount: risks.length,
        competitorsCount: competitors.length,
        aiGenerated: false,
        generatedAt: new Date(),
      },
    });

    res.status(201).json({ success: true, data: report });
  } catch {
    res.status(500).json({ success: false, error: 'Report generation failed' });
  }
});

// GET /api/deals/:dealId/reports
router.get('/:dealId/reports', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }
    const reports = await GeneratedReport.find({ deal: deal._id }).sort('-createdAt');
    res.json({ success: true, data: reports });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch reports' });
  }
});

// GET /api/reports/:reportId
router.get('/reports/:reportId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.reportId)) {
      res.status(400).json({ success: false, error: 'Invalid report ID' });
      return;
    }
    const report = await GeneratedReport.findOne({ _id: req.params.reportId, owner: req.user!._id })
      .populate('deal', 'name acquirer target');
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }
    res.json({ success: true, data: report });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch report' });
  }
});

export default router;
