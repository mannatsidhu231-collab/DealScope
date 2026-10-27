import { Router, Response } from 'express';
import { z } from 'zod';
import { Deal } from '../models/Deal';
import { authenticate, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const dealSchema = z.object({
  name: z.string().min(1).max(200),
  acquirer: z.string().min(1).max(200),
  target: z.string().min(1).max(200),
  industry: z.string().min(1).max(100),
  geography: z.string().max(100).optional().default(''),
  thesis: z.string().max(2000).optional().default(''),
  status: z.enum(['active', 'on_hold', 'completed', 'terminated', 'archived']).optional().default('active'),
  targetTransactionDate: z.string().optional(),
  currency: z.string().max(10).optional().default('USD'),
});

// GET /api/deals
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, search, sort = '-createdAt' } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { owner: req.user!._id };
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { target: { $regex: search, $options: 'i' } },
        { acquirer: { $regex: search, $options: 'i' } },
      ];
    }
    const deals = await Deal.find(filter).sort(sort).limit(100);
    res.json({ success: true, data: deals });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch deals' });
  }
});

// POST /api/deals
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const body = dealSchema.parse(req.body);
    const deal = await Deal.create({ ...body, owner: req.user!._id });
    res.status(201).json({ success: true, data: deal });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create deal' });
    }
  }
});

// GET /api/deals/:dealId
router.get('/:dealId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.dealId)) {
      res.status(400).json({ success: false, error: 'Invalid deal ID' });
      return;
    }
    const deal = await Deal.findOne({ _id: req.params.dealId, owner: req.user!._id });
    if (!deal) {
      res.status(404).json({ success: false, error: 'Deal not found' });
      return;
    }
    res.json({ success: true, data: deal });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch deal' });
  }
});

// PATCH /api/deals/:dealId
router.patch('/:dealId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.dealId)) {
      res.status(400).json({ success: false, error: 'Invalid deal ID' });
      return;
    }
    const body = dealSchema.partial().parse(req.body);
    const deal = await Deal.findOneAndUpdate(
      { _id: req.params.dealId, owner: req.user!._id },
      body,
      { new: true, runValidators: true }
    );
    if (!deal) {
      res.status(404).json({ success: false, error: 'Deal not found' });
      return;
    }
    res.json({ success: true, data: deal });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update deal' });
    }
  }
});

// DELETE /api/deals/:dealId
router.delete('/:dealId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.dealId)) {
      res.status(400).json({ success: false, error: 'Invalid deal ID' });
      return;
    }
    const deal = await Deal.findOneAndDelete({ _id: req.params.dealId, owner: req.user!._id });
    if (!deal) {
      res.status(404).json({ success: false, error: 'Deal not found' });
      return;
    }
    res.json({ success: true, message: 'Deal deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete deal' });
  }
});

export default router;
