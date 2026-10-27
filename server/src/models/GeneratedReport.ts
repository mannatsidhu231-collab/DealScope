import mongoose, { Document, Schema } from 'mongoose';

export interface IGeneratedReport extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  title: string;
  type: 'full_due_diligence' | 'financial_summary' | 'risk_summary' | 'competitive_analysis';
  status: 'generating' | 'ready' | 'failed';
  sections: {
    title: string;
    content: string;
    order: number;
  }[];
  metadata: {
    periodsAnalyzed: string[];
    findingsCount: number;
    risksCount: number;
    competitorsCount: number;
    aiGenerated: boolean;
    generatedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const generatedReportSchema = new Schema<IGeneratedReport>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['full_due_diligence', 'financial_summary', 'risk_summary', 'competitive_analysis'],
    default: 'full_due_diligence',
  },
  status: { type: String, enum: ['generating', 'ready', 'failed'], default: 'generating' },
  sections: [{
    title: String,
    content: String,
    order: Number,
  }],
  metadata: {
    periodsAnalyzed: [String],
    findingsCount: { type: Number, default: 0 },
    risksCount: { type: Number, default: 0 },
    competitorsCount: { type: Number, default: 0 },
    aiGenerated: { type: Boolean, default: false },
    generatedAt: { type: Date, default: Date.now },
  },
}, { timestamps: true });

generatedReportSchema.index({ deal: 1, owner: 1 });

export const GeneratedReport = mongoose.model<IGeneratedReport>('GeneratedReport', generatedReportSchema);
