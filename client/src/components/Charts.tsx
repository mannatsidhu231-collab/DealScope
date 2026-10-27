import React from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine
} from 'recharts';
import { formatCurrency, formatPctSimple } from '../lib/format';

interface ChartData {
  period: string;
  [key: string]: string | number | undefined;
}

const COLORS = {
  green: '#347052',
  greenLight: '#6BAF8D',
  amber: '#A96E24',
  red: '#A3483E',
  blue: '#2D5A8A',
  teal: '#2A7A7A',
  stone: '#74776B',
};

const customTooltipStyle = {
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-light)',
  borderRadius: 4,
  padding: '10px 14px',
  fontSize: 12,
  boxShadow: 'var(--shadow-md)',
  color: 'var(--text-primary)',
};

// Revenue & EBITDA over time
export const RevenueEbitdaChart: React.FC<{ data: ChartData[]; currency?: string }> = ({ data, currency = 'USD' }) => (
  <div className="chart-container">
    <div className="chart-title">Revenue & EBITDA</div>
    <div className="chart-subtitle">Annual performance ({currency} thousands)</div>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barGap={4} barCategoryGap="30%">
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
        <Tooltip
          contentStyle={customTooltipStyle}
          formatter={(v: number, name: string) => [formatCurrency(v, currency), name]}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
        <Bar dataKey="revenue" name="Revenue" fill={COLORS.green} radius={[2, 2, 0, 0]} />
        <Bar dataKey="ebitda" name="EBITDA" fill={COLORS.greenLight} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

// Margin progression
export const MarginChart: React.FC<{ data: ChartData[] }> = ({ data }) => (
  <div className="chart-container">
    <div className="chart-title">Margin Progression</div>
    <div className="chart-subtitle">Gross, EBITDA, and net profit margins (%)</div>
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${v}%`} domain={['auto', 'auto']} />
        <Tooltip
          contentStyle={customTooltipStyle}
          formatter={(v: number) => [`${v.toFixed(1)}%`]}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
        <Line dataKey="grossMargin" name="Gross Margin" stroke={COLORS.green} strokeWidth={2} dot={{ r: 3 }} connectNulls />
        <Line dataKey="ebitdaMargin" name="EBITDA Margin" stroke={COLORS.amber} strokeWidth={2} dot={{ r: 3 }} connectNulls />
        <Line dataKey="netProfitMargin" name="Net Margin" stroke={COLORS.blue} strokeWidth={2} dot={{ r: 3 }} strokeDasharray="4 3" connectNulls />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

// OCF vs Net Income
export const CashFlowQualityChart: React.FC<{ data: ChartData[]; currency?: string }> = ({ data, currency = 'USD' }) => (
  <div className="chart-container">
    <div className="chart-title">Operating Cash Flow vs. Net Income</div>
    <div className="chart-subtitle">Earnings quality indicator ({currency} thousands)</div>
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
        <Tooltip contentStyle={customTooltipStyle} formatter={(v: number, name: string) => [formatCurrency(v, currency), name]} />
        <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
        <ReferenceLine y={0} stroke="var(--border-medium)" strokeDasharray="3 3" />
        <Line dataKey="operatingCashFlow" name="Op. Cash Flow" stroke={COLORS.green} strokeWidth={2} dot={{ r: 3 }} connectNulls />
        <Line dataKey="netIncome" name="Net Income" stroke={COLORS.amber} strokeWidth={2} strokeDasharray="5 3" dot={{ r: 3 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

// Net Debt and leverage
export const LeverageChart: React.FC<{ data: ChartData[]; currency?: string }> = ({ data, currency = 'USD' }) => (
  <div className="chart-container">
    <div className="chart-title">Net Debt & Leverage</div>
    <div className="chart-subtitle">Net debt ({currency} thousands) and Net Debt/EBITDA multiple (right axis)</div>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="left" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
        <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${v.toFixed(1)}x`} />
        <Tooltip contentStyle={customTooltipStyle}
          formatter={(v: number, name: string) => [
            name === 'Net Debt/EBITDA' ? formatMultiple(v) : formatCurrency(v, currency), name
          ]} />
        <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
        <Bar yAxisId="left" dataKey="netDebt" name="Net Debt" fill={COLORS.red} radius={[2, 2, 0, 0]} />
        <Line yAxisId="right" dataKey="netDebtToEbitda" name="Net Debt/EBITDA" stroke={COLORS.amber} strokeWidth={2} dot={{ r: 3 }} connectNulls />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const formatMultiple = (v: number | null): string => v != null ? `${v.toFixed(1)}x` : '—';

// Revenue growth vs receivables growth
export const ReceivablesChart: React.FC<{ data: ChartData[] }> = ({ data }) => (
  <div className="chart-container">
    <div className="chart-title">Revenue Growth vs. Receivables Growth</div>
    <div className="chart-subtitle">Working capital quality indicator (%)</div>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barGap={4} barCategoryGap="35%">
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${v}%`} domain={['auto', 'auto']} />
        <Tooltip contentStyle={customTooltipStyle} formatter={(v: number) => [`${v.toFixed(1)}%`]} />
        <ReferenceLine y={0} stroke="var(--border-medium)" />
        <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
        <Bar dataKey="revenueGrowth" name="Revenue Growth" fill={COLORS.green} radius={[2, 2, 0, 0]} />
        <Bar dataKey="receivablesGrowth" name="Receivables Growth" fill={COLORS.amber} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

// FCF chart
export const FreeCashFlowChart: React.FC<{ data: ChartData[]; currency?: string }> = ({ data, currency = 'USD' }) => (
  <div className="chart-container">
    <div className="chart-title">Free Cash Flow</div>
    <div className="chart-subtitle">Operating cash flow minus capital expenditure ({currency} thousands)</div>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border-light)" />
        <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
        <ReferenceLine y={0} stroke="var(--border-medium)" strokeDasharray="3 3" />
        <Tooltip contentStyle={customTooltipStyle} formatter={(v: number) => [formatCurrency(v, currency), 'Free Cash Flow']} />
        <Bar dataKey="freeCashFlow" name="Free Cash Flow"
          fill={COLORS.green}
          radius={[2, 2, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export { formatPctSimple };
