import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { RiskItem } from '../models/RiskItem';
import { Finding } from '../models/Finding';
import { Deal } from '../models/Deal';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const riskSchema = z.object({
  title: z.string().min(1).max(200),
  category: z.enum(['financial', 'operational', 'legal', 'market', 'strategic', 'regulatory', 'people', 'other']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  likelihood: z.enum(['unlikely', 'possible', 'likely', 'almost_certain']),
  financialImpact: z.number().optional(),
  strategicImpact: z.string().max(500).optional(),
  evidence: z.string().max(2000).optional(),
  source: z.string().max(200).optional(),
  riskOwner: z.string().max(100).optional(),
  mitigation: z.string().max(2000).optional(),
  status: z.enum(['open', 'mitigated', 'accepted', 'closed']).default('open'),
  analystNotes: z.string().max(2000).optional(),
  linkedFinding: z.string().optional(),
});

const verifyDeal = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

// GET /api/deals/:dealId/risks
router.get('/:dealId/risks', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const { severity, status, category } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { deal: deal._id };
    if (severity) filter.severity = severity;
    if (status) filter.status = status;
    if (category) filter.category = category;

    const risks = await RiskItem.find(filter).populate('linkedFinding', 'title severity').sort('-severity');
    res.json({ success: true, data: risks });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch risks' });
  }
});

// POST /api/deals/:dealId/risks
router.post('/:dealId/risks', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const body = riskSchema.parse(req.body);
    const risk = await RiskItem.create({ ...body, deal: deal._id, owner: req.user!._id });
    res.status(201).json({ success: true, data: risk });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create risk' });
    }
  }
});

// PATCH /api/risks/:riskId
router.patch('/risks/:riskId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const body = riskSchema.partial().parse(req.body);
    const risk = await RiskItem.findOneAndUpdate(
      { _id: req.params.riskId, owner: req.user!._id },
      body,
      { new: true }
    );
    if (!risk) { res.status(404).json({ success: false, error: 'Risk not found' }); return; }
    res.json({ success: true, data: risk });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update risk' });
    }
  }
});

// DELETE /api/risks/:riskId
router.delete('/risks/:riskId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const risk = await RiskItem.findOneAndDelete({ _id: req.params.riskId, owner: req.user!._id });
    if (!risk) { res.status(404).json({ success: false, error: 'Risk not found' }); return; }
    res.json({ success: true, message: 'Risk deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete risk' });
  }
});

// POST /api/deals/:dealId/risks/from-finding/:findingId — promote finding to risk
router.post('/:dealId/risks/from-finding/:findingId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const finding = await Finding.findOne({ _id: req.params.findingId, deal: deal._id });
    if (!finding) { res.status(404).json({ success: false, error: 'Finding not found' }); return; }

    const risk = await RiskItem.create({
      deal: deal._id,
      owner: req.user!._id,
      title: finding.title,
      category: 'financial',
      severity: finding.severity,
      likelihood: 'possible',
      evidence: finding.explanation,
      source: 'Automated financial analysis',
      status: 'open',
      linkedFinding: finding._id,
      analystNotes: `Promoted from automated finding. ${finding.recommendedQuestion}`,
    });

    res.status(201).json({ success: true, data: risk });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to promote finding to risk' });
  }
});

export default router;
