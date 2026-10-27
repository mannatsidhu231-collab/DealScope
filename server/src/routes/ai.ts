import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Deal } from '../models/Deal';
import { FinancialPeriod } from '../models/FinancialPeriod';
import { Finding } from '../models/Finding';
import { Scenario } from '../models/Scenario';
import { Competitor } from '../models/Competitor';
import { RiskItem } from '../models/RiskItem';
import { ChatMessage } from '../models/ChatMessage';
import {
  generateFinancialCommentary,
  generateDueDiligenceQuestions,
  generateDealAssessment,
  chatWithDealContext,
  isAIConfigured,
} from '../services/aiService';
import { calculateMetrics } from '../services/financialEngine';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const verifyDeal = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

const checkAI = (res: Response): boolean => {
  if (!isAIConfigured()) {
    res.status(503).json({
      success: false,
      error: 'AI features are not available. Please configure an OpenAI API key.',
      code: 'AI_NOT_CONFIGURED',
    });
    return false;
  }
  return true;
};

// POST /api/deals/:dealId/ai/commentary
router.post('/:dealId/ai/commentary', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!checkAI(res)) return;
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const periods = await FinancialPeriod.find({ deal: deal._id }).sort({ year: 1, quarter: 1 });
    const findings = await Finding.find({ deal: deal._id });
    const metrics = calculateMetrics(periods);

    const commentary = await generateFinancialCommentary({
      dealName: deal.name,
      target: deal.target,
      periods: periods.map(p => ({
        label: p.periodLabel,
        revenue: p.revenue,
        ebitda: p.ebitda,
        netIncome: p.netIncome,
        operatingCashFlow: p.operatingCashFlow,
      })),
      metrics: metrics.map(m => ({ ...m } as unknown as Record<string, string | number | undefined>)),
      findings: findings.map(f => ({
        title: f.title,
        severity: f.severity,
        explanation: f.explanation,
      })),
    });

    res.json({ success: true, data: commentary });
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'AI_NOT_CONFIGURED') {
      res.status(503).json({ success: false, error: 'AI not configured', code: 'AI_NOT_CONFIGURED' });
    } else {
      res.status(500).json({ success: false, error: 'AI commentary generation failed' });
    }
  }
});

// POST /api/deals/:dealId/ai/questions
router.post('/:dealId/ai/questions', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!checkAI(res)) return;
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const findings = await Finding.find({ deal: deal._id, status: { $ne: 'dismissed' } });
    
    const questions = await generateDueDiligenceQuestions({
      dealName: deal.name,
      target: deal.target,
      findings: findings.map(f => ({
        title: f.title,
        severity: f.severity,
        explanation: f.explanation,
        recommendedQuestion: f.recommendedQuestion,
      })),
      missingData: [],
      documentSummaries: [],
    });

    res.json({ success: true, data: questions });
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'AI_NOT_CONFIGURED') {
      res.status(503).json({ success: false, error: 'AI not configured', code: 'AI_NOT_CONFIGURED' });
    } else {
      res.status(500).json({ success: false, error: 'AI questions generation failed' });
    }
  }
});

// POST /api/deals/:dealId/ai/assessment
router.post('/:dealId/ai/assessment', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!checkAI(res)) return;
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const [findings, risks, competitors, scenarios, periods] = await Promise.all([
      Finding.find({ deal: deal._id }),
      RiskItem.find({ deal: deal._id }),
      Competitor.find({ deal: deal._id }),
      Scenario.find({ deal: deal._id }),
      FinancialPeriod.find({ deal: deal._id }).sort({ year: 1 }),
    ]);

    const latestPeriod = periods[periods.length - 1];
    const financialSummary = latestPeriod
      ? `Latest period: ${latestPeriod.periodLabel}. Revenue: ${latestPeriod.revenue ?? 'N/A'}. EBITDA: ${latestPeriod.ebitda ?? 'N/A'}. Net Income: ${latestPeriod.netIncome ?? 'N/A'}.`
      : 'No financial data available.';

    const assessment = await generateDealAssessment({
      deal: { name: deal.name, acquirer: deal.acquirer, target: deal.target, thesis: deal.thesis, industry: deal.industry },
      financialSummary,
      findings: findings.map(f => ({ title: f.title, severity: f.severity, explanation: f.explanation })),
      risks: risks.map(r => ({ title: r.title, severity: r.severity, category: r.category })),
      competitors: competitors.map(c => ({ name: c.name, strengths: c.strengths ?? [], weaknesses: c.weaknesses ?? [] })),
      scenarios: scenarios.map(s => ({ name: s.name, enterpriseValue: s.enterpriseValue, equityValue: s.equityValue })),
    });

    res.json({ success: true, data: assessment });
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'AI_NOT_CONFIGURED') {
      res.status(503).json({ success: false, error: 'AI not configured', code: 'AI_NOT_CONFIGURED' });
    } else {
      res.status(500).json({ success: false, error: 'AI assessment generation failed' });
    }
  }
});

// POST /api/deals/:dealId/ai/chat
router.post('/:dealId/ai/chat', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!checkAI(res)) return;
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const { message } = req.body as { message: string };
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ success: false, error: 'Message is required' });
      return;
    }

    // Save user message
    await ChatMessage.create({
      deal: deal._id,
      owner: req.user!._id,
      role: 'user',
      content: message.trim(),
    });

    // Get conversation history (last 10 messages)
    const history = await ChatMessage.find({ deal: deal._id, owner: req.user!._id })
      .sort('-createdAt').limit(10);
    const conversationMessages = history.reverse().map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // Build deal context
    const [findings, risks, periods] = await Promise.all([
      Finding.find({ deal: deal._id }).limit(10),
      RiskItem.find({ deal: deal._id }).limit(10),
      FinancialPeriod.find({ deal: deal._id }).sort({ year: 1 }).limit(10),
    ]);

    const dealContext = `
Deal: ${deal.name}
Acquirer: ${deal.acquirer}
Target: ${deal.target}
Industry: ${deal.industry}
Thesis: ${deal.thesis || 'Not provided'}
Status: ${deal.status}

Financial Periods: ${periods.map(p => `${p.periodLabel}: Revenue ${p.revenue ?? 'N/A'}, EBITDA ${p.ebitda ?? 'N/A'}`).join('; ')}

Key Findings: ${findings.map(f => `${f.severity.toUpperCase()}: ${f.title}`).join('; ')}

Risks: ${risks.map(r => `${r.severity.toUpperCase()} ${r.category}: ${r.title}`).join('; ')}
    `.trim();

    const { reply } = await chatWithDealContext(conversationMessages, dealContext);

    // Save assistant message
    const assistantMessage = await ChatMessage.create({
      deal: deal._id,
      owner: req.user!._id,
      role: 'assistant',
      content: reply,
    });

    res.json({ success: true, data: { message: assistantMessage } });
  } catch (error: unknown) {
    const err = error as Error;
    if (err.message === 'AI_NOT_CONFIGURED') {
      res.status(503).json({ success: false, error: 'AI not configured', code: 'AI_NOT_CONFIGURED' });
    } else {
      res.status(500).json({ success: false, error: 'Chat failed' });
    }
  }
});

// GET /api/deals/:dealId/ai/chat
router.get('/:dealId/ai/chat', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const messages = await ChatMessage.find({ deal: deal._id, owner: req.user!._id })
      .sort('createdAt').limit(100);
    res.json({ success: true, data: messages });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch chat history' });
  }
});

export default router;
