import mongoose, { Document, Schema } from 'mongoose';

export type FindingSeverity = 'low' | 'medium' | 'high' | 'critical';
export type FindingStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export interface IFinding extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  title: string;
  category: string;
  severity: FindingSeverity;
  status: FindingStatus;
  period?: string;
  observedValues: Record<string, number | string | undefined>;
  rule: string;
  explanation: string;
  recommendedQuestion: string;
  supportingData?: Record<string, unknown>;
  analystNote?: string;
  assignedTo?: string;
  source: 'automated' | 'manual' | 'ai';
  createdAt: Date;
  updatedAt: Date;
}

const findingSchema = new Schema<IFinding>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
  period: String,
  observedValues: { type: Schema.Types.Mixed, default: {} },
  rule: { type: String, required: true },
  explanation: { type: String, required: true },
  recommendedQuestion: { type: String, required: true },
  supportingData: { type: Schema.Types.Mixed },
  analystNote: String,
  assignedTo: String,
  source: { type: String, enum: ['automated', 'manual', 'ai'], default: 'automated' },
}, { timestamps: true });

findingSchema.index({ deal: 1, severity: 1 });
findingSchema.index({ deal: 1, status: 1 });

export const Finding = mongoose.model<IFinding>('Finding', findingSchema);
