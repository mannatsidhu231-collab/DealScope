import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources?: { title: string; documentId?: string; excerpt?: string }[];
  createdAt: Date;
}

const chatMessageSchema = new Schema<IChatMessage>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  sources: [{
    title: String,
    documentId: String,
    excerpt: String,
  }],
}, { timestamps: true });

chatMessageSchema.index({ deal: 1, owner: 1, createdAt: 1 });

export const ChatMessage = mongoose.model<IChatMessage>('ChatMessage', chatMessageSchema);
