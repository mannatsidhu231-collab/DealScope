import mongoose, { Document, Schema } from 'mongoose';

export type DealStatus = 'active' | 'on_hold' | 'completed' | 'terminated' | 'archived';

export interface IDeal extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  acquirer: string;
  target: string;
  industry: string;
  geography: string;
  thesis: string;
  status: DealStatus;
  targetTransactionDate?: Date;
  owner: mongoose.Types.ObjectId;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

const dealSchema = new Schema<IDeal>({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  acquirer: { type: String, required: true, trim: true, maxlength: 200 },
  target: { type: String, required: true, trim: true, maxlength: 200 },
  industry: { type: String, required: true, trim: true, maxlength: 100 },
  geography: { type: String, trim: true, maxlength: 100, default: '' },
  thesis: { type: String, trim: true, maxlength: 2000, default: '' },
  status: { type: String, enum: ['active', 'on_hold', 'completed', 'terminated', 'archived'], default: 'active' },
  targetTransactionDate: { type: Date },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  currency: { type: String, default: 'USD', maxlength: 10 },
}, { timestamps: true });

dealSchema.index({ owner: 1, createdAt: -1 });
dealSchema.index({ owner: 1, status: 1 });

export const Deal = mongoose.model<IDeal>('Deal', dealSchema);
