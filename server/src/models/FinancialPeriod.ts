import mongoose, { Document, Schema } from 'mongoose';

export interface IFinancialPeriod extends Document {
  _id: mongoose.Types.ObjectId;
  deal: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  periodLabel: string;       // e.g., "FY2022", "Q1 2023"
  periodType: 'annual' | 'quarterly';
  year: number;
  quarter?: number;
  currency: string;
  // Income Statement
  revenue?: number;
  cogs?: number;
  grossProfit?: number;
  operatingExpenses?: number;
  ebitda?: number;
  depreciation?: number;
  amortization?: number;
  ebit?: number;
  interestExpense?: number;
  taxExpense?: number;
  netIncome?: number;
  // Balance Sheet
  cash?: number;
  accountsReceivable?: number;
  inventory?: number;
  totalCurrentAssets?: number;
  totalAssets?: number;
  accountsPayable?: number;
  shortTermDebt?: number;
  totalCurrentLiabilities?: number;
  longTermDebt?: number;
  totalDebt?: number;
  totalEquity?: number;
  // Cash Flow
  operatingCashFlow?: number;
  capex?: number;
  freeCashFlow?: number;
  // Source
  sourceDocument?: mongoose.Types.ObjectId;
  importedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const financialPeriodSchema = new Schema<IFinancialPeriod>({
  deal: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  periodLabel: { type: String, required: true, trim: true },
  periodType: { type: String, enum: ['annual', 'quarterly'], default: 'annual' },
  year: { type: Number, required: true },
  quarter: { type: Number, min: 1, max: 4 },
  currency: { type: String, default: 'USD' },
  // Income Statement
  revenue: Number,
  cogs: Number,
  grossProfit: Number,
  operatingExpenses: Number,
  ebitda: Number,
  depreciation: Number,
  amortization: Number,
  ebit: Number,
  interestExpense: Number,
  taxExpense: Number,
  netIncome: Number,
  // Balance Sheet
  cash: Number,
  accountsReceivable: Number,
  inventory: Number,
  totalCurrentAssets: Number,
  totalAssets: Number,
  accountsPayable: Number,
  shortTermDebt: Number,
  totalCurrentLiabilities: Number,
  longTermDebt: Number,
  totalDebt: Number,
  totalEquity: Number,
  // Cash Flow
  operatingCashFlow: Number,
  capex: Number,
  freeCashFlow: Number,
  // Source
  sourceDocument: { type: Schema.Types.ObjectId, ref: 'Document' },
  importedAt: { type: Date, default: Date.now },
}, { timestamps: true });

financialPeriodSchema.index({ deal: 1, year: 1, quarter: 1 });
financialPeriodSchema.index({ deal: 1, owner: 1 });

export const FinancialPeriod = mongoose.model<IFinancialPeriod>('FinancialPeriod', financialPeriodSchema);
