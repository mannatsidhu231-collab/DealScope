import { IFinancialPeriod } from '../models/FinancialPeriod';

export interface CalculatedMetrics {
  periodLabel: string;
  year: number;
  quarter?: number;
  // Growth
  revenueGrowth?: number;
  // Margins
  grossMargin?: number;
  ebitdaMargin?: number;
  ebitMargin?: number;
  netProfitMargin?: number;
  // Cash flow quality
  ocfToNetIncome?: number;
  // Leverage
  netDebt?: number;
  netDebtToEbitda?: number;
  // Working capital
  receivablesGrowth?: number;
  receivablesVsRevenue?: number;
  // Free cash flow
  freeCashFlow?: number;
  // Quality indicators
  revenueGrowthDeceleration?: boolean;
  receivablesGrowingFasterThanRevenue?: boolean;
  negativeFreeCashFlow?: boolean;
}

export interface RedFlagFinding {
  title: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  period?: string;
  observedValues: Record<string, number | string | undefined>;
  rule: string;
  explanation: string;
  recommendedQuestion: string;
  supportingData?: Record<string, unknown>;
}

/**
 * Safe division — returns undefined if denominator is zero or either value is undefined/null.
 */
function safeDiv(numerator: number | undefined | null, denominator: number | undefined | null): number | undefined {
  if (numerator == null || denominator == null || denominator === 0) return undefined;
  return numerator / denominator;
}

/**
 * Safe percentage growth: ((current - previous) / |previous|) * 100
 */
function growthPct(current: number | undefined | null, previous: number | undefined | null): number | undefined {
  if (current == null || previous == null || previous === 0) return undefined;
  return ((current - previous) / Math.abs(previous)) * 100;
}

/**
 * Calculate all financial metrics for a sorted array of financial periods.
 */
export function calculateMetrics(periods: IFinancialPeriod[]): CalculatedMetrics[] {
  const sorted = [...periods].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (a.quarter ?? 0) - (b.quarter ?? 0);
  });

  return sorted.map((period, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const metrics: CalculatedMetrics = {
      periodLabel: period.periodLabel,
      year: period.year,
      quarter: period.quarter,
    };

    // Revenue growth
    metrics.revenueGrowth = growthPct(period.revenue, prev?.revenue);

    // Gross margin = gross profit / revenue * 100
    const gp = period.grossProfit ?? (
      period.revenue != null && period.cogs != null ? period.revenue - period.cogs : undefined
    );
    metrics.grossMargin = safeDiv(gp, period.revenue) != null
      ? (safeDiv(gp, period.revenue)! * 100)
      : undefined;

    // EBITDA margin
    metrics.ebitdaMargin = safeDiv(period.ebitda, period.revenue) != null
      ? (safeDiv(period.ebitda, period.revenue)! * 100)
      : undefined;

    // EBIT margin
    const ebit = period.ebit ?? (
      period.ebitda != null && (period.depreciation != null || period.amortization != null)
        ? period.ebitda - (period.depreciation ?? 0) - (period.amortization ?? 0)
        : undefined
    );
    metrics.ebitMargin = safeDiv(ebit, period.revenue) != null
      ? (safeDiv(ebit, period.revenue)! * 100)
      : undefined;

    // Net profit margin
    metrics.netProfitMargin = safeDiv(period.netIncome, period.revenue) != null
      ? (safeDiv(period.netIncome, period.revenue)! * 100)
      : undefined;

    // OCF / Net Income ratio (quality of earnings)
    metrics.ocfToNetIncome = safeDiv(period.operatingCashFlow, period.netIncome);

    // Net debt = total debt - cash
    if (period.totalDebt != null || period.cash != null) {
      metrics.netDebt = (period.totalDebt ?? 0) - (period.cash ?? 0);
    }

    // Net debt / EBITDA
    if (metrics.netDebt != null && period.ebitda != null) {
      metrics.netDebtToEbitda = safeDiv(metrics.netDebt, period.ebitda);
    }

    // Free cash flow = OCF - capex
    if (period.freeCashFlow != null) {
      metrics.freeCashFlow = period.freeCashFlow;
    } else if (period.operatingCashFlow != null && period.capex != null) {
      metrics.freeCashFlow = period.operatingCashFlow - Math.abs(period.capex);
    }
    metrics.negativeFreeCashFlow = metrics.freeCashFlow != null ? metrics.freeCashFlow < 0 : undefined;

    // Receivables growth vs revenue growth
    metrics.receivablesGrowth = growthPct(period.accountsReceivable, prev?.accountsReceivable);
    if (metrics.revenueGrowth != null && metrics.receivablesGrowth != null) {
      metrics.receivablesGrowingFasterThanRevenue =
        metrics.receivablesGrowth > metrics.revenueGrowth + 10; // >10pp differential
    }

    return metrics;
  });
}

/**
 * Red-flag detection engine.
 */
export function detectRedFlags(periods: IFinancialPeriod[], metrics: CalculatedMetrics[]): RedFlagFinding[] {
  const findings: RedFlagFinding[] = [];

  // Need at least 2 periods for most trend-based checks
  if (periods.length < 2) return findings;

  const sortedMetrics = [...metrics].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (a.quarter ?? 0) - (b.quarter ?? 0);
  });

  // --- Revenue growth deceleration (need at least 3 periods) ---
  if (sortedMetrics.length >= 3) {
    const growthValues = sortedMetrics
      .map(m => m.revenueGrowth)
      .filter((g): g is number => g != null);

    if (growthValues.length >= 3) {
      const recentGrowths = growthValues.slice(-3);
      if (recentGrowths[0] > 0 && recentGrowths[2] < recentGrowths[0] * 0.5) {
        findings.push({
          title: 'Revenue Growth Deceleration',
          category: 'Revenue Quality',
          severity: recentGrowths[2] < 0 ? 'high' : 'medium',
          period: sortedMetrics[sortedMetrics.length - 1].periodLabel,
          observedValues: {
            earliestGrowth: `${recentGrowths[0].toFixed(1)}%`,
            latestGrowth: `${recentGrowths[2].toFixed(1)}%`,
            deceleration: `${(recentGrowths[0] - recentGrowths[2]).toFixed(1)}pp`,
          },
          rule: 'Latest revenue growth < 50% of earlier growth rate',
          explanation: `Revenue growth has decelerated significantly from ${recentGrowths[0].toFixed(1)}% to ${recentGrowths[2].toFixed(1)}%. This warrants investigation into whether the business faces structural headwinds.`,
          recommendedQuestion: 'What are the primary drivers of the revenue growth slowdown? Is this structural or cyclical?',
        });
      }
    }
  }

  // --- Receivables growing faster than revenue ---
  for (const m of sortedMetrics) {
    if (m.receivablesGrowingFasterThanRevenue && m.revenueGrowth != null && m.receivablesGrowth != null) {
      const diff = m.receivablesGrowth - m.revenueGrowth;
      findings.push({
        title: 'Receivables Growing Faster than Revenue',
        category: 'Working Capital',
        severity: diff > 30 ? 'high' : 'medium',
        period: m.periodLabel,
        observedValues: {
          receivablesGrowth: `${m.receivablesGrowth.toFixed(1)}%`,
          revenueGrowth: `${m.revenueGrowth.toFixed(1)}%`,
          differential: `${diff.toFixed(1)}pp`,
        },
        rule: 'Receivables growth exceeds revenue growth by more than 10 percentage points',
        explanation: `Accounts receivable grew ${m.receivablesGrowth.toFixed(1)}% while revenue grew only ${m.revenueGrowth.toFixed(1)}%. This may indicate lenient credit terms, collection issues, or revenue recognition concerns.`,
        recommendedQuestion: 'Has the company changed its credit terms or billing practices? What is the age profile of receivables?',
      });
    }
  }

  // --- EBITDA margin deterioration ---
  const ebitdaMargins = sortedMetrics
    .filter(m => m.ebitdaMargin != null)
    .map(m => ({ period: m.periodLabel, margin: m.ebitdaMargin! }));

  if (ebitdaMargins.length >= 2) {
    const first = ebitdaMargins[0];
    const last = ebitdaMargins[ebitdaMargins.length - 1];
    if (first.margin - last.margin > 5) { // >5pp deterioration
      findings.push({
        title: 'EBITDA Margin Deterioration',
        category: 'Profitability',
        severity: first.margin - last.margin > 8 ? 'high' : 'medium',
        period: `${first.period} to ${last.period}`,
        observedValues: {
          startMargin: `${first.margin.toFixed(1)}%`,
          endMargin: `${last.margin.toFixed(1)}%`,
          deterioration: `${(first.margin - last.margin).toFixed(1)}pp`,
        },
        rule: 'EBITDA margin has declined by more than 5 percentage points over the analysis period',
        explanation: `EBITDA margin has compressed from ${first.margin.toFixed(1)}% to ${last.margin.toFixed(1)}%, a decline of ${(first.margin - last.margin).toFixed(1)} percentage points. This suggests rising costs are outpacing revenue growth.`,
        recommendedQuestion: 'What cost categories are driving margin compression? Are these cost increases temporary or structural?',
      });
    }
  }

  // --- Net debt increasing while EBITDA declines ---
  const leverageData = sortedMetrics.filter(m => m.netDebt != null && sortedMetrics.some(m2 => m2.periodLabel !== m.periodLabel && m2.netDebt != null));
  if (leverageData.length >= 2) {
    const firstLev = leverageData[0];
    const lastLev = leverageData[leverageData.length - 1];
    const period = periods.find(p => p.periodLabel === lastLev.periodLabel);
    const prevPeriod = periods.find(p => p.periodLabel === firstLev.periodLabel);

    if (lastLev.netDebt! > firstLev.netDebt! * 1.25 &&
        period?.ebitda != null && prevPeriod?.ebitda != null &&
        period.ebitda < prevPeriod.ebitda) {
      findings.push({
        title: 'Rising Leverage with Declining Earnings',
        category: 'Financial Risk',
        severity: 'high',
        period: lastLev.periodLabel,
        observedValues: {
          startNetDebt: firstLev.netDebt,
          endNetDebt: lastLev.netDebt,
          startEbitda: prevPeriod?.ebitda,
          endEbitda: period?.ebitda,
        },
        rule: 'Net debt has increased >25% while EBITDA has declined',
        explanation: 'Net debt is rising while earnings are falling, increasing financial risk and reducing debt service capacity.',
        recommendedQuestion: 'What drove the debt increase? What is the current debt service coverage ratio?',
      });
    }
  }

  // --- Net income growing faster than OCF (earnings quality) ---
  for (let i = 1; i < sortedMetrics.length; i++) {
    const curr = sortedMetrics[i];
    const prevIdx = i - 1;
    const prev = sortedMetrics[prevIdx];
    const currPeriod = periods.find(p => p.periodLabel === curr.periodLabel);
    const prevPeriod = periods.find(p => p.periodLabel === prev.periodLabel);

    if (currPeriod?.netIncome != null && prevPeriod?.netIncome != null &&
        currPeriod?.operatingCashFlow != null && prevPeriod?.operatingCashFlow != null) {
      const niGrowth = ((currPeriod.netIncome - prevPeriod.netIncome) / Math.abs(prevPeriod.netIncome)) * 100;
      const ocfGrowth = ((currPeriod.operatingCashFlow - prevPeriod.operatingCashFlow) / Math.abs(prevPeriod.operatingCashFlow)) * 100;

      if (niGrowth > 10 && ocfGrowth < niGrowth - 20) {
        findings.push({
          title: 'Earnings Outpacing Cash Flow',
          category: 'Earnings Quality',
          severity: 'medium',
          period: curr.periodLabel,
          observedValues: {
            netIncomeGrowth: `${niGrowth.toFixed(1)}%`,
            ocfGrowth: `${ocfGrowth.toFixed(1)}%`,
            differential: `${(niGrowth - ocfGrowth).toFixed(1)}pp`,
          },
          rule: 'Net income growth exceeds OCF growth by more than 20 percentage points',
          explanation: `Net income grew ${niGrowth.toFixed(1)}% while operating cash flow grew only ${ocfGrowth.toFixed(1)}%. Sustained divergence between reported earnings and cash flow may indicate accrual-based earnings inflation.`,
          recommendedQuestion: 'What are the primary accrual items driving the gap between net income and operating cash flow?',
        });
      }
    }
  }

  // --- Negative FCF for 2+ consecutive periods ---
  const negFcfPeriods = sortedMetrics.filter(m => m.freeCashFlow != null && m.freeCashFlow < 0);
  if (negFcfPeriods.length >= 2) {
    findings.push({
      title: 'Negative Free Cash Flow — Multiple Periods',
      category: 'Cash Flow',
      severity: negFcfPeriods.length >= 3 ? 'high' : 'medium',
      period: negFcfPeriods.map(m => m.periodLabel).join(', '),
      observedValues: Object.fromEntries(negFcfPeriods.map(m => [m.periodLabel, m.freeCashFlow])),
      rule: 'Free cash flow is negative in 2 or more periods',
      explanation: `Free cash flow has been negative in ${negFcfPeriods.length} periods, indicating the business has consumed cash beyond its operating needs. This requires investigation into capex drivers and working capital trends.`,
      recommendedQuestion: 'Is negative FCF driven by strategic growth investments or operational cash consumption? What is the capex breakdown?',
    });
  }

  return findings;
}

/**
 * Calculate valuation scenario.
 */
export function calculateScenario(inputs: {
  targetEbitda: number;
  evMultiple: number;
  existingDebt: number;
  cash: number;
  annualCostSavings: number;
  annualRevenueSynergies: number;
  implementationCosts: number;
  synergiesTimeToRealize: number;
  taxRate?: number;
  discountRate?: number;
}): {
  enterpriseValue: number;
  equityValue: number;
  netDebt: number;
  totalSynergies: number;
  synergyPaybackPeriod?: number;
  discountedSynergyValue?: number;
  entryMultiple: number;
} {
  const enterpriseValue = inputs.targetEbitda * inputs.evMultiple;
  const netDebt = inputs.existingDebt - inputs.cash;
  const equityValue = enterpriseValue - netDebt;
  const annualSynergies = inputs.annualCostSavings + inputs.annualRevenueSynergies;
  const totalAnnualSynergies = annualSynergies;

  let synergyPaybackPeriod: number | undefined;
  if (annualSynergies > 0 && inputs.implementationCosts > 0) {
    synergyPaybackPeriod = inputs.implementationCosts / annualSynergies;
  }

  let discountedSynergyValue: number | undefined;
  if (inputs.discountRate && inputs.discountRate > 0 && annualSynergies > 0) {
    const r = inputs.discountRate / 100;
    const n = inputs.synergiesTimeToRealize;
    // PV of annuity for synergy realization period, then terminal value
    const pvSynergies = annualSynergies * ((1 - Math.pow(1 + r, -n)) / r);
    // Apply tax shield if tax rate provided
    const afterTaxMultiplier = inputs.taxRate ? (1 - inputs.taxRate / 100) : 1;
    discountedSynergyValue = pvSynergies * afterTaxMultiplier - inputs.implementationCosts;
  }

  return {
    enterpriseValue,
    equityValue,
    netDebt,
    totalSynergies: totalAnnualSynergies,
    synergyPaybackPeriod,
    discountedSynergyValue,
    entryMultiple: inputs.evMultiple,
  };
}
