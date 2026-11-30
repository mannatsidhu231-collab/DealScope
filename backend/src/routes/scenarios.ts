import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Scenario } from '../models/Scenario';
import { Deal } from '../models/Deal';
import { calculateScenario } from '../services/financialEngine';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const scenarioSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['base', 'downside', 'upside', 'custom']).default('base'),
  targetEbitda: z.number(),
  evMultiple: z.number().min(0).max(100),
  existingDebt: z.number().default(0),
  cash: z.number().default(0),
  annualCostSavings: z.number().default(0),
  annualRevenueSynergies: z.number().default(0),
  implementationCosts: z.number().default(0),
  synergiesTimeToRealize: z.number().min(0).max(20).default(3),
  taxRate: z.number().min(0).max(100).optional(),
  discountRate: z.number().min(0).max(100).optional(),
  notes: z.string().max(1000).optional(),
});

const verifyDeal = async (dealId: string, ownerId: mongoose.Types.ObjectId) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) return null;
  return Deal.findOne({ _id: dealId, owner: ownerId });
};

// GET /api/deals/:dealId/scenarios
router.get('/:dealId/scenarios', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }
    const scenarios = await Scenario.find({ deal: deal._id }).sort('type');
    res.json({ success: true, data: scenarios });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch scenarios' });
  }
});

// POST /api/deals/:dealId/scenarios
router.post('/:dealId/scenarios', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const body = scenarioSchema.parse(req.body);
    const calculated = calculateScenario(body);

    const scenario = await Scenario.create({
      ...body,
      ...calculated,
      deal: deal._id,
      owner: req.user!._id,
    });

    res.status(201).json({ success: true, data: scenario });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create scenario' });
    }
  }
});

// PATCH /api/scenarios/:scenarioId
router.patch('/scenarios/:scenarioId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const body = scenarioSchema.partial().parse(req.body);
    const scenario = await Scenario.findOne({ _id: req.params.scenarioId, owner: req.user!._id });
    if (!scenario) { res.status(404).json({ success: false, error: 'Scenario not found' }); return; }

    const merged = { ...scenario.toObject(), ...body };
    const calculated = calculateScenario(merged as Parameters<typeof calculateScenario>[0]);
    
    const updated = await Scenario.findByIdAndUpdate(
      scenario._id,
      { ...body, ...calculated },
      { new: true }
    );
    res.json({ success: true, data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update scenario' });
    }
  }
});

// DELETE /api/scenarios/:scenarioId
router.delete('/scenarios/:scenarioId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scenario = await Scenario.findOneAndDelete({ _id: req.params.scenarioId, owner: req.user!._id });
    if (!scenario) { res.status(404).json({ success: false, error: 'Scenario not found' }); return; }
    res.json({ success: true, message: 'Scenario deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete scenario' });
  }
});

// POST /api/deals/:dealId/scenarios/calculate — instant calculation without saving
router.post('/:dealId/scenarios/calculate', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deal = await verifyDeal(req.params.dealId, req.user!._id);
    if (!deal) { res.status(404).json({ success: false, error: 'Deal not found' }); return; }

    const body = scenarioSchema.parse(req.body);
    const result = calculateScenario(body);
    res.json({ success: true, data: result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Calculation failed' });
    }
  }
});

export default router;
