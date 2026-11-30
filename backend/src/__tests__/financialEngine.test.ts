import { calculateMetrics, detectRedFlags, calculateScenario } from '../services/financialEngine';
import { IFinancialPeriod } from '../models/FinancialPeriod';

// Mock financial periods for testing
const makePeriod = (overrides: Partial<IFinancialPeriod>): IFinancialPeriod => ({
  _id: {} as never,
  deal: {} as never,
  owner: {} as never,
  periodLabel: 'FY2020',
  periodType: 'annual',
  year: 2020,
  currency: 'USD',
  importedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
} as IFinancialPeriod);

describe('Financial Engine — calculateMetrics', () => {
  test('calculates gross margin correctly', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, cogs: 60_000, grossProfit: 40_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].grossMargin).toBeCloseTo(40, 2);
  });

  test('calculates gross margin from revenue - cogs when grossProfit is missing', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, cogs: 60_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].grossMargin).toBeCloseTo(40, 2);
  });

  test('returns undefined gross margin when revenue is zero', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 0, cogs: 0, grossProfit: 0 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].grossMargin).toBeUndefined();
  });

  test('calculates EBITDA margin correctly', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, ebitda: 25_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].ebitdaMargin).toBeCloseTo(25, 2);
  });

  test('calculates net profit margin correctly', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, netIncome: 10_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].netProfitMargin).toBeCloseTo(10, 2);
  });

  test('calculates revenue growth correctly', () => {
    const periods = [
      makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000 }),
      makePeriod({ periodLabel: 'FY2021', year: 2021, revenue: 120_000 }),
    ];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].revenueGrowth).toBeUndefined(); // First period has no prior
    expect(metrics[1].revenueGrowth).toBeCloseTo(20, 2);
  });

  test('returns undefined revenue growth when prior revenue is zero', () => {
    const periods = [
      makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 0 }),
      makePeriod({ periodLabel: 'FY2021', year: 2021, revenue: 10_000 }),
    ];
    const metrics = calculateMetrics(periods);
    expect(metrics[1].revenueGrowth).toBeUndefined();
  });

  test('calculates net debt correctly', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, totalDebt: 50_000, cash: 10_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].netDebt).toBe(40_000);
  });

  test('calculates net debt to EBITDA correctly', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, totalDebt: 50_000, cash: 10_000, ebitda: 10_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].netDebtToEbitda).toBeCloseTo(4, 2);
  });

  test('calculates free cash flow as OCF - capex', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, operatingCashFlow: 15_000, capex: 5_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].freeCashFlow).toBe(10_000);
  });

  test('identifies negative free cash flow', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020, operatingCashFlow: 3_000, capex: 8_000 })];
    const metrics = calculateMetrics(periods);
    expect(metrics[0].negativeFreeCashFlow).toBe(true);
  });

  test('handles missing fields gracefully without crashing', () => {
    const periods = [makePeriod({ periodLabel: 'FY2020', year: 2020 })];
    expect(() => calculateMetrics(periods)).not.toThrow();
  });
});

describe('Financial Engine — detectRedFlags', () => {
  const basePeriods = [
    makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, ebitda: 22_000, accountsReceivable: 8_000, operatingCashFlow: 18_000, netIncome: 10_000 }),
    makePeriod({ periodLabel: 'FY2021', year: 2021, revenue: 130_000, ebitda: 28_000, accountsReceivable: 11_000, operatingCashFlow: 24_000, netIncome: 14_000 }),
    makePeriod({ periodLabel: 'FY2022', year: 2022, revenue: 140_000, ebitda: 19_000, accountsReceivable: 18_000, operatingCashFlow: 14_000, netIncome: 18_000 }),
  ];

  test('detects EBITDA margin deterioration', () => {
    const metrics = calculateMetrics(basePeriods);
    const flags = detectRedFlags(basePeriods, metrics);
    const found = flags.find(f => f.title.includes('EBITDA Margin'));
    expect(found).toBeDefined();
    expect(found?.severity).toBe('high');
  });

  test('detects receivables growing faster than revenue', () => {
    const metrics = calculateMetrics(basePeriods);
    const flags = detectRedFlags(basePeriods, metrics);
    const found = flags.find(f => f.title.includes('Receivables'));
    expect(found).toBeDefined();
  });

  test('detects earnings outpacing cash flow', () => {
    const metrics = calculateMetrics(basePeriods);
    const flags = detectRedFlags(basePeriods, metrics);
    const found = flags.find(f => f.title.includes('Earnings'));
    expect(found).toBeDefined();
  });

  test('returns empty array with insufficient periods', () => {
    const singlePeriod = [basePeriods[0]];
    const metrics = calculateMetrics(singlePeriod);
    const flags = detectRedFlags(singlePeriod, metrics);
    expect(flags).toHaveLength(0);
  });

  test('detects negative free cash flow in multiple periods', () => {
    const negFcfPeriods = [
      makePeriod({ periodLabel: 'FY2020', year: 2020, revenue: 100_000, operatingCashFlow: 5_000, capex: 8_000 }),
      makePeriod({ periodLabel: 'FY2021', year: 2021, revenue: 110_000, operatingCashFlow: 6_000, capex: 10_000 }),
    ];
    const metrics = calculateMetrics(negFcfPeriods);
    const flags = detectRedFlags(negFcfPeriods, metrics);
    const found = flags.find(f => f.title.includes('Free Cash Flow'));
    expect(found).toBeDefined();
  });
});

describe('Financial Engine — calculateScenario', () => {
  const baseInputs = {
    targetEbitda: 10_000,
    evMultiple: 10,
    existingDebt: 30_000,
    cash: 5_000,
    annualCostSavings: 2_000,
    annualRevenueSynergies: 1_000,
    implementationCosts: 5_000,
    synergiesTimeToRealize: 3,
  };

  test('calculates enterprise value correctly', () => {
    const result = calculateScenario(baseInputs);
    expect(result.enterpriseValue).toBe(100_000); // 10000 * 10
  });

  test('calculates net debt correctly', () => {
    const result = calculateScenario(baseInputs);
    expect(result.netDebt).toBe(25_000); // 30000 - 5000
  });

  test('calculates equity value correctly', () => {
    const result = calculateScenario(baseInputs);
    expect(result.equityValue).toBe(75_000); // 100000 - 25000
  });

  test('calculates synergy payback period correctly', () => {
    const result = calculateScenario(baseInputs);
    // totalSynergies = 2000 + 1000 = 3000
    // payback = 5000 / 3000 ≈ 1.67 years
    expect(result.synergyPaybackPeriod).toBeCloseTo(1.67, 1);
  });

  test('handles zero synergies without crashing', () => {
    const result = calculateScenario({ ...baseInputs, annualCostSavings: 0, annualRevenueSynergies: 0 });
    expect(result.synergyPaybackPeriod).toBeUndefined();
  });

  test('calculates discounted synergy value with discount rate', () => {
    const result = calculateScenario({ ...baseInputs, discountRate: 10, taxRate: 25 });
    expect(result.discountedSynergyValue).toBeDefined();
    expect(typeof result.discountedSynergyValue).toBe('number');
  });
});
