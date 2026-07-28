import type { CostLineInput, DriverInput, AssumptionSetInput } from "@/domain/types";
import type { SolutionBlueprint } from "./types";

export function blueprintToCostLines(blueprint: SolutionBlueprint): CostLineInput[] {
  return blueprint.resources.map((r) => {
    const amount = r.estimatedQuantity * r.unitCostEstimate;
    const driver = blueprint.drivers.find((d) => d.code === r.driverCode);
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
      notes: `${r.rationale}${r.resourceType === "risk_technical" ? " [TECH_RISK]" : ""}`,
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

export function blueprintToDrivers(blueprint: SolutionBlueprint): DriverInput[] {
  return blueprint.drivers.map((d) => ({
    id: d.id,
    code: d.code,
    label: d.label,
    unit: d.unit,
    quantity: d.quantity,
    source: d.source,
    owner: d.owner,
  }));
}

export function blueprintToAssumptions(
  blueprint: SolutionBlueprint,
): AssumptionSetInput {
  return {
    id: `as-${blueprint.id}`,
    name: `Supuestos · ${blueprint.title}`,
    isActive: true,
    items: blueprint.assumptions.map((a) => ({
      id: a.id,
      code: a.code,
      label: a.label,
      value: a.value,
      unit: a.unit,
      source: a.source,
      isCritical: a.isCritical,
    })),
  };
}
