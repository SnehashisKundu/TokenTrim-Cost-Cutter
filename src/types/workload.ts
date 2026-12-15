import { z } from 'zod';

export const TaskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
]);

export const QualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

export const ProviderIdSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq', // Open-weight hosted provider (Llama)
]);

export const WorkloadLineSchema = z.object({
  id: z.string(),
  label: z.string().min(1).default('Workload Line'),
  provider: ProviderIdSchema,
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().nonnegative(),
  avgInputTokens: z.number().int().positive(),
  avgOutputTokens: z.number().int().nonnegative(),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(1), // 0.0 to 1.0 (e.g., 0.6 = 60%)
  batchableShare: z.number().min(0).max(1),      // 0.0 to 1.0
  inferredFields: z.array(z.string()).optional(), // Tracks which fields AI guessed
});

export const WorkloadPayloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1),
});

export type TaskType = z.infer<typeof TaskTypeSchema>;
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;
export type ProviderId = z.infer<typeof ProviderIdSchema>;
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;
export type WorkloadPayload = z.infer<typeof WorkloadPayloadSchema>;

// Quality tier scale: 1 = Small/Fast, 2 = Mid-tier, 3 = Frontier
export type QualityTier = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  tierLabel: 'flagship' | 'mid' | 'small';
  inputPricePer1M: number;       // USD per 1M input tokens
  outputPricePer1M: number;      // USD per 1M output tokens
  cacheReadPricePer1M: number | null;  // null if provider doesn't support prompt caching
  cacheWritePricePer1M: number | null; // Optional write overhead
  batchDiscountRate: number;     // e.g., 0.50 means 50% off standard tokens; 0 if unsupported
  supportsRouting: boolean;      // Can route easy queries to a smaller sibling
  taskTiers: Record<TaskType, QualityTier>;
  benchmarkNote: string;
  sourceUrl: string;
}

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedDiscountSavings: number; // Meterline flat 20%
}

export interface LineCostResult {
  lineId: string;
  label: string;
  currentMonthlyCost: number;
  optimisedMonthlyCost: number; // After public levers (downgrade, cache, batch, routing)
  meterlineMonthlyCost: number; // After Meterline 20% committed discount
  monthlySavings: number;
  annualSavings: number;
  recommendedModel: ModelSpec;
  recommendationReason: string;
  topThreeOptions: Array<{
    model: ModelSpec;
    projectedMonthlyCost: number;
    qualityTier: QualityTier;
    tradeOff: string;
  }>;
  levers: LeverBreakdown;
}

export interface TotalCostReport {
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  meterlineMonthlySpend: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  aggregatedLevers: LeverBreakdown;
  lineResults: LineCostResult[];
}