import type {
  AssumptionSetInput,
  CostLineInput,
  DriverInput,
  PricingConfigInput,
} from "@/domain/types";
import type { UserProject } from "./types";

export function projectToCostLines(project: UserProject): CostLineInput[] {
  return project.resources.map((r) => {
    const amount = r.estimatedQuantity * r.unitCostEstimate;
    const driver = project.drivers.find((d) => d.code === r.driverCode);
    const driverQty = driver?.quantity ?? r.estimatedQuantity;

    const base: CostLineInput = {
      id: r.id,
      category: r.category,
      subcategory: r.subcategory,
      label: r.name,
      amount,
      behavior: r.behavior,
      nature: r.nature,
      timing: r.timing,
      frequency: r.frequency,
      unit: r.unit,
      driverId: driver?.id,
      notes: r.rationale,
    };

    if (r.behavior === "variable") {
      return {
        ...base,
        amount: 0,
        ratePerDriver: r.unitCostEstimate,
        driverQuantity: driverQty,
      };
    }

    if (r.behavior === "semi_variable") {
      // Sin campos separados en UI: la línea capturada es la porción fija.
      return {
        ...base,
        fixedPortion: amount,
        variablePortion: 0,
        driverQuantity: driverQty,
      };
    }

    if (r.behavior === "stepped") {
      return {
        ...base,
        stepSize: 1,
        stepCost: r.unitCostEstimate,
        driverQuantity: driverQty,
      };
    }

    return base;
  });
}

export function projectToDrivers(project: UserProject): DriverInput[] {
  return project.drivers.map((d) => ({
    id: d.id,
    code: d.code,
    label: d.label,
    unit: d.unit,
    quantity: d.quantity,
    source: d.source,
    owner: d.owner,
  }));
}

export function projectToAssumptions(project: UserProject): AssumptionSetInput {
  return {
    id: `as-${project.id}`,
    name: `Supuestos · ${project.title || project.id}`,
    isActive: project.assumptions.length > 0,
    items: project.assumptions.map((a) => ({
      id: a.id,
      code: a.code,
      label: a.label,
      value: a.value === "" ? "" : a.value,
      unit: a.unit,
      source: a.source,
      isCritical: a.isCritical,
    })),
  };
}

export function defaultPricingDraft(): PricingConfigInput {
  return {
    method: "target_margin",
    targetMargin: undefined,
    markup: undefined,
    expectedVolume: 0,
    contractMonths: 12,
    marginFloor: 0,
    discountCeiling: 0,
    roundingRule: "none",
    discounts: [],
    slaUplift: 0,
    complexityUplift: 0,
    riskUplift: 0,
  };
}
