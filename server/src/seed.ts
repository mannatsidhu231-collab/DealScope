/**
 * DealScope Seed Script
 * 
 * Creates a fictional sample acquisition for demonstration purposes.
 * ALL DATA IS ILLUSTRATIVE AND DOES NOT REPRESENT ANY REAL COMPANY.
 * 
 * Sample Deal: Meridian Industrial Partners acquiring NovaCast Technologies
 * A fictional industrial automation software company.
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/database';
import { User } from './models/User';
import { Deal } from './models/Deal';
import { FinancialPeriod } from './models/FinancialPeriod';
import { Finding } from './models/Finding';
import { Scenario } from './models/Scenario';
import { Competitor } from './models/Competitor';
import { RiskItem } from './models/RiskItem';
import { calculateMetrics, detectRedFlags, calculateScenario } from './services/financialEngine';

async function seed() {
  await connectDB();

  // Clean existing seed data
  console.log('🌱 Starting seed...');

  // Create demo user
  const existingUser = await User.findOne({ email: 'demo@dealscope.io' });
  let user = existingUser;
  
  if (!user) {
    user = await User.create({
      name: 'Alex Morgan',
      email: 'demo@dealscope.io',
      password: 'DemoPass123!',
      role: 'analyst',
    });
    console.log('✅ Created demo user: demo@dealscope.io / DemoPass123!');
  } else {
    console.log('ℹ️  Demo user already exists');
  }

  // Clear existing seed deal if present
  const existingDeal = await Deal.findOne({ name: 'NovaCast Technologies Acquisition', owner: user._id });
  if (existingDeal) {
    await Promise.all([
      FinancialPeriod.deleteMany({ deal: existingDeal._id }),
      Finding.deleteMany({ deal: existingDeal._id }),
      Scenario.deleteMany({ deal: existingDeal._id }),
      Competitor.deleteMany({ deal: existingDeal._id }),
      RiskItem.deleteMany({ deal: existingDeal._id }),
      Deal.findByIdAndDelete(existingDeal._id),
    ]);
    console.log('🗑️  Cleared existing sample deal');
  }

  // Create deal
  const deal = await Deal.create({
    name: 'NovaCast Technologies Acquisition',
    acquirer: 'Meridian Industrial Partners',
    target: 'NovaCast Technologies',
    industry: 'Industrial Automation Software',
    geography: 'North America',
    thesis: 'NovaCast Technologies is a leading provider of industrial automation software serving mid-market manufacturing companies. Meridian Industrial Partners believes an acquisition would provide immediate access to NovaCast\'s installed customer base of 340+ manufacturing facilities, its proprietary real-time process control algorithms, and a recurring software revenue base. Strategic rationale includes cross-selling Meridian\'s hardware products into NovaCast\'s accounts, accelerating NovaCast\'s international expansion, and achieving cost synergies through shared R&D and back-office consolidation.',
    status: 'active',
    targetTransactionDate: new Date('2025-06-30'),
    owner: user._id,
    currency: 'USD',
  });
  console.log('✅ Created deal:', deal.name);

  // ILLUSTRATIVE FINANCIAL DATA — NOT REAL COMPANY DATA
  // NovaCast Technologies — Annual financial periods (in thousands USD)
  const financialData = [
    {
      periodLabel: 'FY2020',
      periodType: 'annual' as const,
      year: 2020,
      currency: 'USD',
      revenue: 48_200,
      cogs: 18_900,
      grossProfit: 29_300,
      operatingExpenses: 21_400,
      ebitda: 9_100,
      depreciation: 1_200,
      amortization: 800,
      ebit: 7_100,
      interestExpense: 1_100,
      taxExpense: 1_500,
      netIncome: 4_500,
      cash: 8_400,
      accountsReceivable: 6_200,
      inventory: 1_100,
      totalCurrentAssets: 16_800,
      accountsPayable: 3_400,
      totalCurrentLiabilities: 7_200,
      longTermDebt: 22_000,
      totalDebt: 24_000,
      totalEquity: 31_500,
      operatingCashFlow: 7_800,
      capex: 2_100,
      freeCashFlow: 5_700,
    },
    {
      periodLabel: 'FY2021',
      periodType: 'annual' as const,
      year: 2021,
      currency: 'USD',
      revenue: 58_700,
      cogs: 22_100,
      grossProfit: 36_600,
      operatingExpenses: 24_800,
      ebitda: 13_200,
      depreciation: 1_400,
      amortization: 900,
      ebit: 10_900,
      interestExpense: 1_050,
      taxExpense: 2_400,
      netIncome: 7_450,
      cash: 11_200,
      accountsReceivable: 8_900,
      inventory: 1_300,
      totalCurrentAssets: 22_400,
      accountsPayable: 4_100,
      totalCurrentLiabilities: 8_600,
      longTermDebt: 20_000,
      totalDebt: 22_000,
      totalEquity: 38_400,
      operatingCashFlow: 11_400,
      capex: 2_800,
      freeCashFlow: 8_600,
    },
    {
      periodLabel: 'FY2022',
      periodType: 'annual' as const,
      year: 2022,
      currency: 'USD',
      revenue: 71_300,
      cogs: 27_400,
      grossProfit: 43_900,
      operatingExpenses: 31_200,
      ebitda: 15_100,
      depreciation: 1_700,
      amortization: 1_100,
      ebit: 12_300,
      interestExpense: 1_400,
      taxExpense: 2_700,
      netIncome: 8_200,
      cash: 9_600,
      accountsReceivable: 13_800,  // Receivables growing faster than revenue
      inventory: 1_600,
      totalCurrentAssets: 26_200,
      accountsPayable: 5_200,
      totalCurrentLiabilities: 10_800,
      longTermDebt: 28_000,   // Debt increased
      totalDebt: 30_500,
      totalEquity: 44_100,
      operatingCashFlow: 10_200,   // OCF below prior year despite earnings growth
      capex: 4_200,
      freeCashFlow: 6_000,
    },
    {
      periodLabel: 'FY2023',
      periodType: 'annual' as const,
      year: 2023,
      currency: 'USD',
      revenue: 79_400,
      cogs: 31_900,
      grossProfit: 47_500,
      operatingExpenses: 37_800,
      ebitda: 12_800,       // EBITDA declined despite revenue growth
      depreciation: 2_100,
      amortization: 1_300,
      ebit: 9_400,
      interestExpense: 2_100,
      taxExpense: 1_700,
      netIncome: 5_600,
      cash: 7_200,
      accountsReceivable: 17_600,  // Continued receivables buildup
      inventory: 2_200,
      totalCurrentAssets: 28_900,
      accountsPayable: 6_100,
      totalCurrentLiabilities: 12_400,
      longTermDebt: 33_000,
      totalDebt: 36_200,
      totalEquity: 46_800,
      operatingCashFlow: 8_900,
      capex: 5_800,
      freeCashFlow: 3_100,  // FCF compressed significantly
    },
  ];

  const periods = await FinancialPeriod.insertMany(
    financialData.map(p => ({ ...p, deal: deal._id, owner: user!._id, importedAt: new Date() }))
  );
  console.log(`✅ Created ${periods.length} financial periods`);

  // Run automated analysis to generate findings
  const metricsData = calculateMetrics(periods);
  const redFlags = detectRedFlags(periods, metricsData);

  if (redFlags.length > 0) {
    await Finding.insertMany(
      redFlags.map(f => ({
        ...f,
        deal: deal._id,
        owner: user!._id,
        status: 'open',
        source: 'automated',
      }))
    );
    console.log(`✅ Created ${redFlags.length} automated findings`);
  }

  // Manual finding example
  await Finding.create({
    deal: deal._id,
    owner: user!._id,
    title: 'Increased Sales & Marketing Spend Without Proportional Revenue Impact',
    category: 'Cost Management',
    severity: 'medium',
    status: 'investigating',
    period: 'FY2022–FY2023',
    observedValues: {
      opexGrowth: '21.2%',
      revenueGrowth: '11.4%',
    },
    rule: 'Operating expenses growing significantly faster than revenue for 2+ periods',
    explanation: 'Operating expenses grew 21.2% in FY2023 vs revenue growth of 11.4%. Without a breakdown of the cost categories, it is unclear whether this reflects investment in sales capacity, customer acquisition spend, or cost inefficiencies.',
    recommendedQuestion: 'What is the breakdown of operating expense growth by category (S&M, R&D, G&A)? Is the company in an investment phase, and when is the payback expected?',
    source: 'automated',
  });

  // Valuation scenarios
  const baseInputs = {
    name: 'Base Case',
    type: 'base' as const,
    targetEbitda: 14_500,   // Normalized EBITDA estimate
    evMultiple: 10.5,
    existingDebt: 36_200,
    cash: 7_200,
    annualCostSavings: 3_200,
    annualRevenueSynergies: 1_800,
    implementationCosts: 6_500,
    synergiesTimeToRealize: 3,
    taxRate: 25,
    discountRate: 10,
    notes: 'Base case assumes normalized EBITDA excluding one-time costs, and synergy realization over 3 years',
  };

  const baseCalc = calculateScenario(baseInputs);
  await Scenario.create({ ...baseInputs, ...baseCalc, deal: deal._id, owner: user!._id });

  const downsideInputs = {
    name: 'Downside Case',
    type: 'downside' as const,
    targetEbitda: 11_500,
    evMultiple: 8.5,
    existingDebt: 36_200,
    cash: 7_200,
    annualCostSavings: 1_500,
    annualRevenueSynergies: 500,
    implementationCosts: 7_500,
    synergiesTimeToRealize: 5,
    taxRate: 25,
    discountRate: 12,
    notes: 'Downside scenario assumes margin compression continues, integration challenges, and limited synergy realization',
  };
  const downsideCalc = calculateScenario(downsideInputs);
  await Scenario.create({ ...downsideInputs, ...downsideCalc, deal: deal._id, owner: user!._id });

  const upsideInputs = {
    name: 'Upside Case',
    type: 'upside' as const,
    targetEbitda: 17_500,
    evMultiple: 12.0,
    existingDebt: 36_200,
    cash: 7_200,
    annualCostSavings: 4_500,
    annualRevenueSynergies: 4_000,
    implementationCosts: 6_000,
    synergiesTimeToRealize: 2,
    taxRate: 25,
    discountRate: 9,
    notes: 'Upside assumes successful international expansion, full cross-selling into Meridian hardware accounts, and margin recovery',
  };
  const upsideCalc = calculateScenario(upsideInputs);
  await Scenario.create({ ...upsideInputs, ...upsideCalc, deal: deal._id, owner: user!._id });

  console.log('✅ Created 3 valuation scenarios');

  // Competitors
  await Competitor.insertMany([
    {
      deal: deal._id,
      owner: user!._id,
      name: 'NovaCast Technologies',
      isTarget: true,
      industry: 'Industrial Automation Software',
      products: ['ProControl Suite', 'RealTime Process Monitor', 'NovaCast Analytics'],
      customerSegments: ['Mid-market manufacturers', 'Chemical processing', 'Food & beverage'],
      geographies: ['North America'],
      businessModel: 'Subscription software (80% ARR) + Professional services (20%)',
      pricing: 'Tiered annual subscription, $50K-$400K per facility',
      differentiators: ['Real-time process control algorithms', 'Deep manufacturing process expertise', '340+ installed base'],
      strengths: ['Strong NRR of ~115%', 'Deep domain expertise', 'Long customer relationships (avg 8 years)'],
      weaknesses: ['Limited international presence', 'Single geography concentration', 'Declining margin trend'],
      sources: [{ title: 'NovaCast CIM — Illustrative', excerpt: 'Sample data for demonstration purposes only' }],
    },
    {
      deal: deal._id,
      owner: user!._id,
      name: 'IndusTech Pro',
      isTarget: false,
      industry: 'Industrial Automation Software',
      products: ['IndusTech Platform', 'ConnectedFactory'],
      customerSegments: ['Large enterprise manufacturers', 'Automotive', 'Aerospace'],
      geographies: ['North America', 'Europe', 'Asia-Pacific'],
      businessModel: 'Enterprise licensing + SaaS',
      pricing: '$200K–$2M annual contracts',
      differentiators: ['Global scale', 'Enterprise-grade reliability', 'Broad industry coverage'],
      strengths: ['Global footprint', 'Strong R&D', 'Blue-chip customer base'],
      weaknesses: ['Less agile for mid-market', 'Higher implementation complexity'],
      sources: [{ title: 'Illustrative competitor profile' }],
    },
    {
      deal: deal._id,
      owner: user!._id,
      name: 'FactoryAI Systems',
      isTarget: false,
      industry: 'Industrial Automation Software',
      products: ['FactoryAI Core', 'PredictiveMaint'],
      customerSegments: ['Discrete manufacturing', 'EV & clean energy'],
      geographies: ['North America'],
      businessModel: 'SaaS + AI-powered analytics',
      pricing: 'Usage-based, $30K–$200K annually',
      differentiators: ['AI/ML differentiation', 'Modern cloud architecture', 'Rapid deployment'],
      strengths: ['Modern tech stack', 'AI capabilities', 'Faster implementation'],
      weaknesses: ['Newer entrant, limited track record', 'Smaller installed base', 'Less process depth'],
      sources: [{ title: 'Illustrative competitor profile' }],
    },
  ]);
  console.log('✅ Created 3 competitor profiles');

  // Risk items
  await RiskItem.insertMany([
    {
      deal: deal._id,
      owner: user!._id,
      title: 'Revenue Concentration — Top 5 customers represent 38% of ARR',
      category: 'financial',
      severity: 'high',
      likelihood: 'possible',
      strategicImpact: 'Loss of any top customer would materially impact revenue',
      evidence: 'Per CIM data, top 5 customers = ~$30M ARR',
      source: 'Deal CIM (illustrative)',
      riskOwner: 'Deal Team',
      mitigation: 'Negotiate customer retention arrangements; conduct reference calls with top accounts pre-close',
      status: 'open',
    },
    {
      deal: deal._id,
      owner: user!._id,
      title: 'EBITDA Margin Compression — Trend deterioration over 2 years',
      category: 'financial',
      severity: 'high',
      likelihood: 'likely',
      financialImpact: 3_500_000,
      strategicImpact: 'If margins continue to decline, acquisition multiple may prove expensive',
      evidence: 'EBITDA margins declined from 22.5% (FY2021) to 16.1% (FY2023)',
      source: 'Financial analysis',
      mitigation: 'Understand cost drivers; model normalized EBITDA excluding non-recurring items; establish clear margin recovery milestones',
      status: 'open',
    },
    {
      deal: deal._id,
      owner: user!._id,
      title: 'Integration Execution Risk',
      category: 'operational',
      severity: 'medium',
      likelihood: 'possible',
      strategicImpact: 'Failed integration could disrupt customer relationships and accelerate churn',
      evidence: 'NovaCast has no prior acquisition history; culture may be difficult to integrate',
      riskOwner: 'Integration Team',
      mitigation: 'Retain key technical and customer-facing staff through earn-outs; appoint dedicated integration manager',
      status: 'open',
    },
    {
      deal: deal._id,
      owner: user!._id,
      title: 'Rising Competition from AI-Native Entrants',
      category: 'market',
      severity: 'medium',
      likelihood: 'likely',
      strategicImpact: 'FactoryAI and similar entrants with modern tech stacks could erode NovaCast\'s competitive position',
      evidence: 'FactoryAI raised $85M Series C in 2023; growing pipeline in NovaCast target segments',
      mitigation: 'Accelerate NovaCast product roadmap investment; evaluate AI capabilities acquisition',
      status: 'open',
    },
  ]);
  console.log('✅ Created 4 risk items');

  console.log('\n🎉 Seed complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Demo credentials:');
  console.log('  Email:    demo@dealscope.io');
  console.log('  Password: DemoPass123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n⚠️  ALL DATA IS ILLUSTRATIVE AND FICTIONAL.');
  console.log('   It does not represent any real company.\n');

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
