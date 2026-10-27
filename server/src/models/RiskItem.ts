import mongoose, { Document, Schema } from 'mongoose';

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';
export type RiskLikelihood = 'unlikely' | 'possible' | 'likely' | 'almost_certain';
export type RiskStatus = 'open' | 'mitigated' | 'accepted' | 'closed';

export interface IRiskItem extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  title: string;
  category: 'financial' | 'operational' | 'legal' | 'market' | 'strategic' | 'regulatory' | 'people' | 'other';
  severity: RiskSeverity;
  likelihood: RiskLikelihood;
  financialImpact?: number;
  strategicImpact?: string;
  evidence?: string;
  source?: string;
  riskOwner?: string;
  mitigation?: string;
  status: RiskStatus;
  analystNotes?: string;
  linkedFinding?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const riskSchema = new Schema<IRiskItem>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['financial', 'operational', 'legal', 'market', 'strategic', 'regulatory', 'people', 'other'],
    required: true,
  },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  likelihood: { type: String, enum: ['unlikely', 'possible', 'likely', 'almost_certain'], required: true },
  financialImpact: Number,
  strategicImpact: String,
  evidence: String,
  source: String,
  riskOwner: String,
  mitigation: String,
  status: { type: String, enum: ['open', 'mitigated', 'accepted', 'closed'], default: 'open' },
  analystNotes: String,
  linkedFinding: { type: Schema.Types.ObjectId, ref: 'Finding' },
}, { timestamps: true });

riskSchema.index({ deal: 1, severity: 1 });
riskSchema.index({ deal: 1, status: 1 });

export const RiskItem = mongoose.model<IRiskItem>('RiskItem', riskSchema);
