import {
  LeverBreakdown,
  LineCostResult,
  ModelSpec,
  QualityRequirement,
  QualityTier,
  TotalCostReport,
  WorkloadLine,
} from '@/types/workload';

const METERLINE_COMMITTED_DISCOUNT = 0.20; // Flat 20% off list price
const ROUTING_EASY_TRAFFIC_SHARE = 0.30;   // 30% of traffic routed to small model when staying on Tier 2/3

function getRequiredMinTier(req: QualityRequirement): QualityTier {
  switch (req) {
    case 'must_stay_frontier':
      return 3;
    case 'good_enough':
      return 2;
    case 'cheapest_that_works':
      return 1;
  }
}

function calculateRawMonthlyCost(
  requests: number,
  inputTokens: number,
  outputTokens: number,
  model: ModelSpec
): number {
  const totalInputM = (requests * inputTokens) / 1_000_000;
  const totalOutputM = (requests * outputTokens) / 1_000_000;
  return totalInputM * model.inputPricePer1M + totalOutputM * model.outputPricePer1M;
}

export function evaluateWorkloadLine(
  line: WorkloadLine,
  catalog: ModelSpec[]
): LineCostResult {
  const currentModel = catalog.find((m) => m.id === line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: ${line.modelId}`);
  }

  const currentMonthlyCost = calculateRawMonthlyCost(
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    currentModel
  );

  // 1. MODEL DOWNGRADE LEVER
  const minTier = getRequiredMinTier(line.qualityRequirement);
  const eligibleModels = catalog
    .filter((m) => m.taskTiers[line.taskType] >= minTier)
    .map((m) => ({
      model: m,
      rawCost: calculateRawMonthlyCost(
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
        m
      ),
    }))
    .sort((a, b) => a.rawCost - b.rawCost);

  // Pick cheapest eligible model, unless current model is already cheaper/equal
  const bestCandidate = eligibleModels[0]?.model ?? currentModel;
  const recommendedModel =
    calculateRawMonthlyCost(line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens, bestCandidate) <
    currentMonthlyCost
      ? bestCandidate
      : currentModel;

  const postDowngradeCost = calculateRawMonthlyCost(
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    recommendedModel
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeCost);

  // 2. PROMPT CACHING LEVER (Applied strictly on recommendedModel)
  let cachingSavings = 0;
  if (
    line.repeatedPrefixShare > 0 &&
    recommendedModel.cacheReadPricePer1M !== null &&
    recommendedModel.cacheReadPricePer1M < recommendedModel.inputPricePer1M
  ) {
    const cachedInputTokensM =
      (line.requestsPerMonth * line.avgInputTokens * line.repeatedPrefixShare) / 1_000_000;
    const priceDiff = recommendedModel.inputPricePer1M - recommendedModel.cacheReadPricePer1M;
    cachingSavings = Math.max(0, cachedInputTokensM * priceDiff);
  }
  const postCachingCost = postDowngradeCost - cachingSavings;

  // 3. BATCH PRICING LEVER (Applied on remaining cost after caching)
  let batchSavings = 0;
  if (line.batchableShare > 0 && recommendedModel.batchDiscountRate > 0) {
    batchSavings = postCachingCost * line.batchableShare * recommendedModel.batchDiscountRate;
  }
  const postBatchCost = postCachingCost - batchSavings;

  // 4. SMART ROUTING LEVER (Only if recommendedModel is not already a small/Tier 1 model)
  let routingSavings = 0;
  if (recommendedModel.tierLabel !== 'small') {
    const smallestSibling = catalog
      .filter((m) => m.provider === recommendedModel.provider && m.tierLabel === 'small')
      .sort((a, b) => a.inputPricePer1M - b.inputPricePer1M)[0];

    if (smallestSibling && smallestSibling.inputPricePer1M < recommendedModel.inputPricePer1M) {
      const ratio =
        (smallestSibling.inputPricePer1M + smallestSibling.outputPricePer1M) /
        (recommendedModel.inputPricePer1M + recommendedModel.outputPricePer1M);
      const effectiveDiscountOnRoutedShare = Math.max(0, 1 - ratio);
      routingSavings = postBatchCost * ROUTING_EASY_TRAFFIC_SHARE * effectiveDiscountOnRoutedShare;
    }
  }
  const optimisedMonthlyCost = Math.max(0, postBatchCost - routingSavings);

  // 5. METERLINE COMMITTED CAPACITY (Flat 20% on top of optimised spend)
  const committedDiscountSavings = optimisedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const meterlineMonthlyCost = optimisedMonthlyCost - committedDiscountSavings;

  const monthlySavings = Math.max(0, currentMonthlyCost - meterlineMonthlyCost);
  const annualSavings = monthlySavings * 12;

  // Top 3 model options comparison
  const topThreeOptions = eligibleModels.slice(0, 3).map(({ model, rawCost }) => ({
    model,
    projectedMonthlyCost: rawCost,
    qualityTier: model.taskTiers[line.taskType],
    tradeOff:
      model.id === recommendedModel.id
        ? 'Best cost-to-quality fit for your threshold'
        : model.tierLabel === 'flagship'
        ? 'Highest reasoning ceiling, higher token cost'
        : 'Alternative provider balance of speed and context',
  }));

  const recommendationReason =
    recommendedModel.id === currentModel.id
      ? `${currentModel.name} is already optimal for your ${line.qualityRequirement.replace(/_/g, ' ')} requirement; savings come from caching, batching, and committed capacity.`
      : `Switching from ${currentModel.name} to ${recommendedModel.name} meets your Tier ${minTier} quality bar for ${line.taskType} while cutting base token rates.`;

  return {
    lineId: line.id,
    label: line.label,
    currentMonthlyCost,
    optimisedMonthlyCost,
    meterlineMonthlyCost,
    monthlySavings,
    annualSavings,
    recommendedModel,
    recommendationReason,
    topThreeOptions,
    levers: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      committedDiscountSavings,
    },
  };
}

export function generateCostReport(
  lines: WorkloadLine[],
  catalog: ModelSpec[]
): TotalCostReport {
  const lineResults = lines.map((line) => evaluateWorkloadLine(line, catalog));

  const aggregatedLevers: LeverBreakdown = {
    downgradeSavings: 0,
    cachingSavings: 0,
    batchSavings: 0,
    routingSavings: 0,
    committedDiscountSavings: 0,
  };

  let currentMonthlySpend = 0;
  let optimisedMonthlySpend = 0;
  let meterlineMonthlySpend = 0;

  for (const res of lineResults) {
    currentMonthlySpend += res.currentMonthlyCost;
    optimisedMonthlySpend += res.optimisedMonthlyCost;
    meterlineMonthlySpend += res.meterlineMonthlyCost;

    aggregatedLevers.downgradeSavings += res.levers.downgradeSavings;
    aggregatedLevers.cachingSavings += res.levers.cachingSavings;
    aggregatedLevers.batchSavings += res.levers.batchSavings;
    aggregatedLevers.routingSavings += res.levers.routingSavings;
    aggregatedLevers.committedDiscountSavings += res.levers.committedDiscountSavings;
  }

  const totalMonthlySavings = Math.max(0, currentMonthlySpend - meterlineMonthlySpend);

  return {
    currentMonthlySpend,
    optimisedMonthlySpend,
    meterlineMonthlySpend,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    aggregatedLevers,
    lineResults,
  };
}