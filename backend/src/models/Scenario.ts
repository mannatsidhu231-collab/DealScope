import mongoose, { Document, Schema } from 'mongoose';

export interface IScenario extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  name: string;
  type: 'base' | 'downside' | 'upside' | 'custom';
  // Inputs
  targetEbitda: number;
  evMultiple: number;
  existingDebt: number;
  cash: number;
  annualCostSavings: number;
  annualRevenueSynergies: number;
  implementationCosts: number;
  synergiesTimeToRealize: number; // years
  taxRate?: number;
  discountRate?: number;
  // Calculated outputs (stored for reference)
  enterpriseValue: number;
  equityValue: number;
  netDebt: number;
  totalSynergies: number;
  synergyPaybackPeriod?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const scenarioSchema = new Schema<IScenario>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['base', 'downside', 'upside', 'custom'], default: 'base' },
  targetEbitda: { type: Number, required: true },
  evMultiple: { type: Number, required: true },
  existingDebt: { type: Number, default: 0 },
  cash: { type: Number, default: 0 },
  annualCostSavings: { type: Number, default: 0 },
  annualRevenueSynergies: { type: Number, default: 0 },
  implementationCosts: { type: Number, default: 0 },
  synergiesTimeToRealize: { type: Number, default: 3 },
  taxRate: Number,
  discountRate: Number,
  enterpriseValue: { type: Number, required: true },
  equityValue: { type: Number, required: true },
  netDebt: { type: Number, required: true },
  totalSynergies: { type: Number, default: 0 },
  synergyPaybackPeriod: Number,
  notes: String,
}, { timestamps: true });

scenarioSchema.index({ deal: 1 });

export const Scenario = mongoose.model<IScenario>('Scenario', scenarioSchema);
