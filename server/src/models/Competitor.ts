import mongoose, { Document, Schema } from 'mongoose';

export interface ICompetitor extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  name: string;
  isTarget: boolean;
  industry?: string;
  products?: string[];
  customerSegments?: string[];
  geographies?: string[];
  businessModel?: string;
  pricing?: string;
  differentiators?: string[];
  strengths?: string[];
  weaknesses?: string[];
  opportunities?: string[];
  threats?: string[];
  notes?: string;
  sources?: { title: string; url?: string; date?: string; excerpt?: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const competitorSchema = new Schema<ICompetitor>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  isTarget: { type: Boolean, default: false },
  industry: String,
  products: [String],
  customerSegments: [String],
  geographies: [String],
  businessModel: String,
  pricing: String,
  differentiators: [String],
  strengths: [String],
  weaknesses: [String],
  opportunities: [String],
  threats: [String],
  notes: String,
  sources: [{
    title: { type: String, required: true },
    url: String,
    date: String,
    excerpt: String,
  }],
}, { timestamps: true });

competitorSchema.index({ deal: 1 });

export const Competitor = mongoose.model<ICompetitor>('Competitor', competitorSchema);
