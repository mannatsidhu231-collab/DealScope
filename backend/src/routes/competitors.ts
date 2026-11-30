import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Competitor } from '../models/Competitor';
import { Deal } from '../models/Deal';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const sourceSchema = z.object({
  title: z.string().min(1).max(200),
  url: z.string().url().optional(),
  date: z.string().optional(),
  excerpt: z.string().max(500).optional(),
});

const competitorSchema = z.object({
  name: z.string().min(1).max(200),
  isTarget: z.boolean().default(false),
  industry: z.string().max(100).optional(),
  products: z.array(z.string()).optional().default([]),
  customerSegments: z.array(z.string()).optional().default([]),
  geographies: z.array(z.string()).optional().default([]),
  businessModel: z.string().max(1000).optional(),
  pricing: z.string().max(500).optional(),
  differentiators: z.array(z.string()).optional().default([]),
  strengths: z.array(z.string()).optional().default([]),
  weaknesses: z.array(z.string()).optional().default([]),
  opportunities: z.array(z.string()).optional().default([]),
  threats: z.array(z.string()).optional().default([]),
  notes: z.string().max(2000).optional(),
  sources: z.array(sourceSchema).optional().default([]),
});

const verifyDeal = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

// GET /api/deals/:dealId/competitors
router.get('/:dealId/competitors', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }
    const competitors = await Competitor.find({ deal: deal._id }).sort('name');
    res.json({ success: true, data: competitors });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch competitors' });
  }
});

// POST /api/deals/:dealId/competitors
router.post('/:dealId/competitors', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const body = competitorSchema.parse(req.body);
    const competitor = await Competitor.create({ ...body, deal: deal._id, owner: req.user!._id });
    res.status(201).json({ success: true, data: competitor });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create competitor' });
    }
  }
});

// PATCH /api/competitors/:competitorId
router.patch('/competitors/:competitorId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const body = competitorSchema.partial().parse(req.body);
    const competitor = await Competitor.findOneAndUpdate(
      { _id: req.params.competitorId, owner: req.user!._id },
      body,
      { new: true }
    );
    if (!competitor) { res.status(404).json({ success: false, error: 'Competitor not found' }); return; }
    res.json({ success: true, data: competitor });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update competitor' });
    }
  }
});

// DELETE /api/competitors/:competitorId
router.delete('/competitors/:competitorId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const competitor = await Competitor.findOneAndDelete({ _id: req.params.competitorId, owner: req.user!._id });
    if (!competitor) { res.status(404).json({ success: false, error: 'Competitor not found' }); return; }
    res.json({ success: true, message: 'Competitor deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete competitor' });
  }
});

export default router;
