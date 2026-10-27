import mongoose, { Document, Schema } from 'mongoose';

export type DocumentStatus = 'pending' | 'processing' | 'processed' | 'failed';
export type DocumentType = 'pdf' | 'csv' | 'xlsx' | 'other';

export interface IDocument extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  documentType: DocumentType;
  status: DocumentStatus;
  extractedText?: string;
  extractionError?: string;
  filePath: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  documentType: { type: String, enum: ['pdf', 'csv', 'xlsx', 'other'], required: true },
  status: { type: String, enum: ['pending', 'processing', 'processed', 'failed'], default: 'pending' },
  extractedText: String,
  extractionError: String,
  filePath: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed },
}, { timestamps: true });

documentSchema.index({ deal: 1, status: 1 });
documentSchema.index({ deal: 1, owner: 1 });

export const DocumentModel = mongoose.model<IDocument>('Document', documentSchema);
