import type {
  CostResult,
  DiscountInput,
  PricingConfigInput,
  PricingResult,
  PricingWaterfallStep,
} from "../types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function applyCommercialRounding(
  price: number,
  rule: PricingConfigInput["roundingRule"],
): number {
  switch (rule) {
    case "nearest_1":
      return Math.round(price);
    case "nearest_10":
      return Math.round(price / 10) * 10;
    case "nearest_100":
      return Math.round(price / 100) * 100;
    case "commercial_99":
      return Math.floor(price / 100) * 100 + 99;
    case "none":
    default:
      return round2(price);
  }
}

function applyDiscounts(
  listPrice: number,
  discounts: DiscountInput[],
): { netPrice: number; waterfall: PricingWaterfallStep[]; totalDiscount: number } {
  const waterfall: PricingWaterfallStep[] = [
    { label: "Precio lista", amount: round2(listPrice), delta: 0 },
  ];
  let current = listPrice;
  let totalDiscount = 0;

  for (const d of discounts) {
    const delta =
      d.type === "percent" ? current * (d.value / 100) : Math.min(d.value, current);
    current -= delta;
    totalDiscount += delta;
    waterfall.push({
      label: d.label,
      amount: round2(current),
      delta: -round2(delta),
    });
  }

  waterfall.push({
    label: "Precio neto",
    amount: round2(current),
    delta: -round2(totalDiscount),
  });

  return {
    netPrice: round2(current),
    waterfall,
    totalDiscount: round2(totalDiscount),
  };
}

/**
 * Motor de pricing configurable.
 * Cost-Plus = Costo × (1 + Markup)
 * Margen objetivo = Costo / (1 - Margen)
 */
export function calculatePricing(
  cost: CostResult,
  config: PricingConfigInput,
  options?: {
    variableCostTotal?: number;
    operatingCostTotal?: number;
    implementationCost?: number;
    monthlyContributionOverride?: number;
  },
): PricingResult {
  const relatedCost = cost.totalCost;
  let rawList = 0;

  switch (config.method) {
    case "cost_plus": {
      const markup = config.markup ?? 0;
      rawList = relatedCost * (1 + markup);
      break;
    }
    case "target_margin": {
      const m = config.targetMargin ?? 0;
      if (m >= 1) throw new Error("El margen objetivo debe ser < 1 (ej. 0.35 = 35%).");
      rawList = relatedCost / (1 - m);
      break;
    }
    case "hybrid_fixed_variable": {
      const vol = config.expectedVolume || 0;
      rawList = (config.fixedFee ?? 0) + (config.variableRate ?? 0) * vol;
      break;
    }
    case "volume": {
      const vol = config.expectedVolume || 0;
      const tier =
        config.volumeTiers?.find(
          (t) => vol >= t.minQty && (t.maxQty == null || vol <= t.maxQty),
        ) ?? config.volumeTiers?.[config.volumeTiers.length - 1];
      rawList = (tier?.unitPrice ?? config.listPriceOverride ?? 0) * vol;
      break;
    }
    case "package":
    case "sla":
    case "complexity":
    case "risk":
    default: {
      rawList = config.listPriceOverride ?? relatedCost * (1 + (config.markup ?? 0.3));
      break;
    }
  }

  const uplift =
    1 +
    (config.slaUplift ?? 0) +
    (config.complexityUplift ?? 0) +
    (config.riskUplift ?? 0);
  rawList *= uplift;

  const listPrice = applyCommercialRounding(rawList, config.roundingRule);
  const { netPrice, waterfall, totalDiscount } = applyDiscounts(
    listPrice,
    config.discounts,
  );

  const revenue = netPrice;
  const grossMargin = revenue - relatedCost;
  const grossMarginPct = revenue > 0 ? grossMargin / revenue : 0;

  const variableCosts = options?.variableCostTotal ?? cost.composition
    .filter((c) => c.nature === "direct")
    .reduce((a, c) => a + c.amount, 0);
  const contributionMargin = revenue - variableCosts;
  const contributionMarginPct = revenue > 0 ? contributionMargin / revenue : 0;

  const operatingCosts = options?.operatingCostTotal ?? relatedCost;
  const operatingMargin = revenue - operatingCosts;
  const operatingMarginPct = revenue > 0 ? operatingMargin / revenue : 0;

  const unitPrice =
    config.expectedVolume > 0 ? netPrice / config.expectedVolume : netPrice;
  const unitVariable =
    config.expectedVolume > 0 ? variableCosts / config.expectedVolume : variableCosts;
  const fixedCosts = Math.max(relatedCost - variableCosts, 0);
  const breakEvenVolume =
    unitPrice - unitVariable > 0
      ? round2(fixedCosts / (unitPrice - unitVariable))
      : null;

  const monthlyContribution =
    options?.monthlyContributionOverride ??
    (config.contractMonths && config.contractMonths > 0
      ? contributionMargin / config.contractMonths
      : contributionMargin / 12);
  const implementation = options?.implementationCost ?? cost.oneTimeCost;
  const paybackMonths =
    monthlyContribution > 0 ? round2(implementation / monthlyContribution) : null;

  const effectiveDiscountPct = listPrice > 0 ? totalDiscount / listPrice : 0;
  const discountHeadroomPct = Math.max(
    0,
    round2((grossMarginPct - config.marginFloor) * 100) / 100,
  );

  const approvalReasons: string[] = [];
  if (grossMarginPct < config.marginFloor) {
    approvalReasons.push(
      `Margen bruto ${(grossMarginPct * 100).toFixed(1)}% bajo piso ${(config.marginFloor * 100).toFixed(1)}%`,
    );
  }
  if (effectiveDiscountPct > config.discountCeiling) {
    approvalReasons.push(
      `Descuento efectivo ${(effectiveDiscountPct * 100).toFixed(1)}% supera techo ${(config.discountCeiling * 100).toFixed(1)}%`,
    );
  }
  for (const d of config.discounts) {
    if (d.requiresApproval) {
      approvalReasons.push(`Descuento manual requiere aprobación: ${d.label}`);
    }
  }

  return {
    listPrice: round2(listPrice),
    netPrice: round2(netPrice),
    effectiveDiscountPct: round2(effectiveDiscountPct),
    grossMargin: round2(grossMargin),
    grossMarginPct: round2(grossMarginPct),
    contributionMargin: round2(contributionMargin),
    contributionMarginPct: round2(contributionMarginPct),
    operatingMargin: round2(operatingMargin),
    operatingMarginPct: round2(operatingMarginPct),
    breakEvenVolume,
    paybackMonths,
    discountHeadroomPct,
    waterfall,
    requiresApproval: approvalReasons.length > 0,
    approvalReasons,
  };
}
