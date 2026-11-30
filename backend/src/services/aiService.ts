import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';

let geminiClient: GoogleGenerativeAI | null = null;

export const isAIConfigured = (): boolean => {
  return !!process.env.GEMINI_API_KEY;
};

const getGeminiClient = (): GoogleGenerativeAI => {
  if (!geminiClient) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('AI_NOT_CONFIGURED');
    }
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return geminiClient;
};

const modelName = () => process.env.GEMINI_MODEL || 'gemini-1.5-flash';

// Schema for financial commentary
const financialCommentarySchema = z.object({
  summary: z.string(),
  trends: z.array(z.string()),
  concerns: z.array(z.string()),
  positives: z.array(z.string()),
  keyQuestion: z.string(),
});

// Schema for due diligence questions
const dueDiligenceQuestionsSchema = z.object({
  questions: z.array(z.object({
    priority: z.enum(['high', 'medium', 'low']),
    category: z.string(),
    question: z.string(),
    rationale: z.string(),
  })),
});

// Schema for deal assessment
const dealAssessmentSchema = z.object({
  investmentThesis: z.string(),
  potentialBenefits: z.array(z.string()),
  keyRisks: z.array(z.string()),
  importantUnknowns: z.array(z.string()),
  conditionsToStrengthenThesis: z.array(z.string()),
  evidenceBasedConclusion: z.string(),
  disclaimer: z.string(),
});

async function callAI<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodSchema<T>,
  maxTokens = 2000
): Promise<T> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: modelName(),
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: maxTokens,
      temperature: 0.3,
    },
    systemInstruction: systemPrompt,
  });

  const result = await model.generateContent(userPrompt);
  const content = result.response.text();
  if (!content) throw new Error('Empty AI response');

  const parsed = JSON.parse(content);
  return schema.parse(parsed);
}

export const generateFinancialCommentary = async (context: {
  dealName: string;
  target: string;
  periods: Array<{ label: string; revenue?: number; ebitda?: number; netIncome?: number; operatingCashFlow?: number }>;
  metrics: Array<Record<string, number | string | undefined>>;
  findings: Array<{ title: string; severity: string; explanation: string }>;
}) => {
  const systemPrompt = `You are a senior financial analyst at a boutique investment bank. 
  Provide objective, evidence-based commentary on financial data. 
  Always distinguish between calculated metrics, trends, and analytical interpretation.
  Never fabricate financial figures. Only comment on data provided.
  Respond in JSON format.`;

  const userPrompt = `Analyze the following financial data for ${context.target} (Deal: ${context.dealName}).

Financial Periods: ${JSON.stringify(context.periods, null, 2)}
Calculated Metrics: ${JSON.stringify(context.metrics, null, 2)}
Detected Findings: ${JSON.stringify(context.findings, null, 2)}

Provide commentary covering key trends, concerns, and positives. Be specific and reference the data.`;

  return callAI(systemPrompt, userPrompt, financialCommentarySchema, 1500);
};

export const generateDueDiligenceQuestions = async (context: {
  dealName: string;
  target: string;
  findings: Array<{ title: string; severity: string; explanation: string; recommendedQuestion: string }>;
  missingData: string[];
  documentSummaries: string[];
}) => {
  const systemPrompt = `You are a senior M&A due diligence analyst.
  Generate prioritized, specific due diligence questions based on the provided financial findings and gaps.
  Questions must be grounded in the evidence provided, not generic.
  Respond in JSON format.`;

  const userPrompt = `Generate due diligence questions for ${context.target} (Deal: ${context.dealName}).

Detected Financial Findings: ${JSON.stringify(context.findings, null, 2)}
Missing Data Points: ${context.missingData.join(', ')}
Document Context: ${context.documentSummaries.join('; ')}

Generate specific, prioritized questions. Each question should have a clear rationale tied to the evidence.`;

  return callAI(systemPrompt, userPrompt, dueDiligenceQuestionsSchema, 2000);
};

export const generateDealAssessment = async (context: {
  deal: { name: string; acquirer: string; target: string; thesis: string; industry: string };
  financialSummary: string;
  findings: Array<{ title: string; severity: string; explanation: string }>;
  risks: Array<{ title: string; severity: string; category: string }>;
  competitors: Array<{ name: string; strengths: string[]; weaknesses: string[] }>;
  scenarios: Array<{ name: string; enterpriseValue: number; equityValue: number }>;
}) => {
  const systemPrompt = `You are a senior M&A advisor synthesizing due diligence findings into a deal assessment.
  Your assessment must be evidence-based and clearly distinguish facts from interpretation.
  Do not make a binary buy/don't-buy recommendation.
  Do not fabricate data or make up financial figures.
  Always include appropriate caveats about the limitations of the analysis.
  Respond in JSON format.`;

  const userPrompt = `Synthesize this deal assessment for ${context.deal.acquirer} acquiring ${context.deal.target}.

Deal Thesis: ${context.deal.thesis}
Industry: ${context.deal.industry}
Financial Summary: ${context.financialSummary}
Key Findings: ${JSON.stringify(context.findings, null, 2)}
Risks: ${JSON.stringify(context.risks, null, 2)}
Competitors: ${JSON.stringify(context.competitors, null, 2)}
Valuation Scenarios: ${JSON.stringify(context.scenarios, null, 2)}

Provide an evidence-based assessment covering investment thesis, benefits, risks, unknowns, and conditions.`;

  return callAI(systemPrompt, userPrompt, dealAssessmentSchema, 2500);
};

export const chatWithDealContext = async (
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  dealContext: string
): Promise<{ reply: string; sources: string[] }> => {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: modelName(),
    generationConfig: {
      maxOutputTokens: 1500,
      temperature: 0.4,
    },
    systemInstruction: `You are DealScope AI, an M&A and financial analysis assistant.
You have access to the following deal context:

${dealContext}

Guidelines:
- Only answer questions based on the provided context.
- Clearly distinguish between calculated facts, user assumptions, and your interpretations.
- If information is not available in the context, say so explicitly.
- Do not fabricate financial figures, market data, or company information.
- Do not reveal information about other users' deals.
- Ask clarifying questions when queries are ambiguous.
- Cite specific data points when making claims.`,
  });

  const history = messages.slice(0, -1).map(m => ({
    role: m.role === 'assistant' ? 'model' as const : 'user' as const,
    parts: [{ text: m.content }],
  }));

  const lastMessage = messages[messages.length - 1];
  const chat = model.startChat({ history });
  const result = await chat.sendMessage(lastMessage?.content ?? '');
  const reply = result.response.text() ?? 'I was unable to generate a response.';
  return { reply, sources: [] };
};
