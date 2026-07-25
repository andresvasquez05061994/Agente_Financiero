import { calculateCosting } from "./costing";
import { calculatePricing } from "./pricing";
import type {
  AssumptionSetInput,
  CostLineInput,
  DriverInput,
  ModelKpis,
  PricingConfigInput,
  PricingResult,
  CostResult,
  ScenarioDelta,
  ScenarioInput,
} from "../types";

export interface ScenarioBundle {
  scenario: ScenarioInput;
  cost: CostResult;
  pricing: PricingResult;
  kpis: ModelKpis;
}

function applyDeltas(
  lines: CostLineInput[],
  drivers: DriverInput[],
  pricing: PricingConfigInput,
  assumptions: AssumptionSetInput | null,
  deltas: ScenarioDelta,
): {
  lines: CostLineInput[];
  drivers: DriverInput[];
  pricing: PricingConfigInput;
  assumptions: AssumptionSetInput | null;
} {
  const nextDrivers = drivers.map((d) => ({
    ...d,
    quantity: deltas.driverOverrides?.[d.id] ?? d.quantity,
  }));

  const nextLines = lines.map((l) => ({
    ...l,
    amount: deltas.costOverrides?.[l.id] ?? l.amount,
  }));

  const nextPricing: PricingConfigInput = {
    ...pricing,
    ...deltas.pricingOverrides,
    discounts: deltas.pricingOverrides?.discounts ?? pricing.discounts,
  };

  let nextAssumptions = assumptions;
  if (assumptions && deltas.assumptionOverrides) {
    nextAssumptions = {
      ...assumptions,
      items: assumptions.items.map((item) => ({
        ...item,
        value: deltas.assumptionOverrides?.[item.code] ?? item.value,
      })),
    };
  }

  return {
    lines: nextLines,
    drivers: nextDrivers,
    pricing: nextPricing,
    assumptions: nextAssumptions,
  };
}

function toKpis(
  cost: CostResult,
  pricing: PricingResult,
  vsBase: number | null,
  vsPrev: number | null,
): ModelKpis {
  return {
    totalCost: cost.totalCost,
    unitCost: cost.unitCost,
    listPrice: pricing.listPrice,
    netPrice: pricing.netPrice,
    grossMarginPct: pricing.grossMarginPct,
    contributionMarginPct: pricing.contributionMarginPct,
    operatingMarginPct: pricing.operatingMarginPct,
    effectiveDiscountPct: pricing.effectiveDiscountPct,
    breakEvenVolume: pricing.breakEvenVolume,
    paybackMonths: pricing.paybackMonths,
    customerProfitability: pricing.grossMargin,
    packageProfitability: pricing.contributionMargin,
    vsPreviousVersionPct: vsPrev,
    vsBaseScenarioPct: vsBase,
  };
}

/** Escenarios guardan solo deltas sobre la base. */
export function evaluateScenarios(
  baseLines: CostLineInput[],
  baseDrivers: DriverInput[],
  basePricing: PricingConfigInput,
  scenarios: ScenarioInput[],
  assumptions: AssumptionSetInput | null,
  marginFloorAlert = 0.2,
): { bundles: ScenarioBundle[]; alerts: string[] } {
  const baseScenario =
    scenarios.find((s) => s.kind === "base") ??
    ({
      id: "base",
      kind: "base" as const,
      name: "Base",
      deltas: {},
    } satisfies ScenarioInput);

  const ordered = [
    baseScenario,
    ...scenarios.filter((s) => s.id !== baseScenario.id),
  ];

  const alerts: string[] = [];
  let baseNet: number | null = null;
  const bundles: ScenarioBundle[] = [];

  for (const scenario of ordered) {
    const applied = applyDeltas(
      baseLines,
      baseDrivers,
      basePricing,
      assumptions,
      scenario.deltas,
    );

    if (assumptions && !applied.assumptions?.isActive && scenario.kind === "base") {
      alerts.push("No hay set de supuestos activo: la cotización no puede emitirse.");
    }

    const cost = calculateCosting(
      applied.lines,
      applied.drivers,
      applied.pricing.expectedVolume,
      applied.pricing.contractMonths ?? 12,
    );
    const pricing = calculatePricing(cost, applied.pricing);

    if (pricing.grossMarginPct < marginFloorAlert) {
      alerts.push(
        `${scenario.name}: margen ${(pricing.grossMarginPct * 100).toFixed(1)}% bajo umbral ${(marginFloorAlert * 100).toFixed(0)}%`,
      );
    }

    const vsBase =
      baseNet != null && baseNet !== 0
        ? (pricing.netPrice - baseNet) / baseNet
        : null;
    if (scenario.kind === "base") baseNet = pricing.netPrice;

    bundles.push({
      scenario,
      cost,
      pricing,
      kpis: toKpis(cost, pricing, vsBase, null),
    });
  }

  return { bundles, alerts };
}

/** Sensibilidad univariable: varía un driver en un rango. */
export function runUnivariateSensitivity(
  lines: CostLineInput[],
  drivers: DriverInput[],
  pricing: PricingConfigInput,
  driverId: string,
  values: number[],
): Array<{ driverValue: number; netPrice: number; grossMarginPct: number; totalCost: number }> {
  return values.map((value) => {
    const nextDrivers = drivers.map((d) =>
      d.id === driverId ? { ...d, quantity: value } : d,
    );
    const cost = calculateCosting(
      lines,
      nextDrivers,
      pricing.expectedVolume,
      pricing.contractMonths ?? 12,
    );
    const result = calculatePricing(cost, pricing);
    return {
      driverValue: value,
      netPrice: result.netPrice,
      grossMarginPct: result.grossMarginPct,
      totalCost: cost.totalCost,
    };
  });
}
