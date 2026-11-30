import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { FinancialPeriod } from '../models/FinancialPeriod';
import { Finding } from '../models/Finding';
import { Deal } from '../models/Deal';
import { calculateMetrics, detectRedFlags } from '../services/financialEngine';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const financialPeriodSchema = z.object({
  periodLabel: z.string().min(1).max(50),
  periodType: z.enum(['annual', 'quarterly']).default('annual'),
  year: z.number().int().min(1900).max(2100),
  quarter: z.number().int().min(1).max(4).optional(),
  currency: z.string().default('USD'),
  revenue: z.number().optional(),
  cogs: z.number().optional(),
  grossProfit: z.number().optional(),
  operatingExpenses: z.number().optional(),
  ebitda: z.number().optional(),
  depreciation: z.number().optional(),
  amortization: z.number().optional(),
  ebit: z.number().optional(),
  interestExpense: z.number().optional(),
  taxExpense: z.number().optional(),
  netIncome: z.number().optional(),
  cash: z.number().optional(),
  accountsReceivable: z.number().optional(),
  inventory: z.number().optional(),
  totalCurrentAssets: z.number().optional(),
  totalAssets: z.number().optional(),
  accountsPayable: z.number().optional(),
  shortTermDebt: z.number().optional(),
  totalCurrentLiabilities: z.number().optional(),
  longTermDebt: z.number().optional(),
  totalDebt: z.number().optional(),
  totalEquity: z.number().optional(),
  operatingCashFlow: z.number().optional(),
  capex: z.number().optional(),
  freeCashFlow: z.number().optional(),
});

const importBatchSchema = z.object({
  periods: z.array(financialPeriodSchema).min(1).max(20),
  replaceExisting: z.boolean().default(false),
});

const verifyDealOwnership = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

// POST /api/deals/:dealId/financials/import
router.post('/:dealId/financials/import', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDealOwnership(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const body = importBatchSchema.parse(req.body);

    if (body.replaceExisting) {
      await FinancialPeriod.deleteMany({ deal: deal._id });
    }

    const periods = await FinancialPeriod.insertMany(
      body.periods.map(p => ({ ...p, deal: deal._id, owner: req.user!._id, importedAt: new Date() }))
    );

    res.status(201).json({ success: true, data: periods, count: periods.length });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Import failed' });
    }
  }
});

// GET /api/deals/:dealId/financials
router.get('/:dealId/financials', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDealOwnership(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const periods = await FinancialPeriod.find({ deal: deal._id }).sort({ year: 1, quarter: 1 });
    const metrics = calculateMetrics(periods);

    res.json({ success: true, data: { periods, metrics } });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch financials' });
  }
});

// POST /api/deals/:dealId/financials/analyze
router.post('/:dealId/financials/analyze', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDealOwnership(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const periods = await FinancialPeriod.find({ deal: deal._id }).sort({ year: 1, quarter: 1 });
    if (periods.length < 1) {
      res.status(400).json({ success: false, error: 'No financial data available for analysis' });
      return;
    }

    const metrics = calculateMetrics(periods);
    const redFlags = detectRedFlags(periods, metrics);

    // Clear existing automated findings and recreate
    await Finding.deleteMany({ deal: deal._id, source: 'automated' });

    const newFindings = await Finding.insertMany(
      redFlags.map(f => ({
        ...f,
        deal: deal._id,
        owner: req.user!._id,
        status: 'open',
        source: 'automated',
      }))
    );

    res.json({
      success: true,
      data: {
        metrics,
        findings: newFindings,
        summary: {
          periodsAnalyzed: periods.length,
          findingsDetected: newFindings.length,
          highSeverity: newFindings.filter(f => f.severity === 'high' || f.severity === 'critical').length,
        },
      },
    });
  } catch {
    res.status(500).json({ success: false, error: 'Analysis failed' });
  }
});

// GET /api/deals/:dealId/findings
router.get('/:dealId/findings', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDealOwnership(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const { severity, status } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { deal: deal._id };
    if (severity) filter.severity = severity;
    if (status) filter.status = status;

    const findings = await Finding.find(filter).sort('-createdAt');
    res.json({ success: true, data: findings });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch findings' });
  }
});

// PATCH /api/deals/:dealId/findings/:findingId
router.patch('/:dealId/findings/:findingId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDealOwnership(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const updateSchema = z.object({
      status: z.enum(['open', 'investigating', 'resolved', 'dismissed']).optional(),
      analystNote: z.string().max(2000).optional(),
      assignedTo: z.string().max(100).optional(),
    });

    const body = updateSchema.parse(req.body);
    const finding = await Finding.findOneAndUpdate(
      { _id: req.params.findingId, deal: deal._id },
      body,
      { new: true }
    );
    if (!finding) { res.status(404).json({ success: false, error: 'Finding not found' }); return; }
    res.json({ success: true, data: finding });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update finding' });
    }
  }
});

export default router;
