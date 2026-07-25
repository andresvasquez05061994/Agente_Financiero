import type {
  CostLineInput,
  CostResult,
  CostBreakdownItem,
  DriverInput,
  Frequency,
} from "../types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Normaliza un monto a base mensual según frecuencia. */
export function toMonthly(amount: number, frequency: Frequency): number {
  switch (frequency) {
    case "one_time":
      return 0;
    case "monthly":
    case "per_unit":
      return amount;
    case "quarterly":
      return amount / 3;
    case "annual":
      return amount / 12;
    case "per_contract":
      return amount;
    default:
      return amount;
  }
}

function resolveLineAmount(line: CostLineInput, drivers: DriverInput[]): number {
  if (line.behavior === "variable" && line.driverId) {
    const driver = drivers.find((d) => d.id === line.driverId);
    const qty = line.driverQuantity ?? driver?.quantity ?? 0;
    return (line.ratePerDriver ?? line.amount) * qty;
  }

  if (line.behavior === "semi_variable") {
    const driver = line.driverId
      ? drivers.find((d) => d.id === line.driverId)
      : undefined;
    const qty = line.driverQuantity ?? driver?.quantity ?? 0;
    return (line.fixedPortion ?? 0) + (line.variablePortion ?? 0) * qty;
  }

  if (line.behavior === "stepped") {
    const driver = line.driverId
      ? drivers.find((d) => d.id === line.driverId)
      : undefined;
    const qty = line.driverQuantity ?? driver?.quantity ?? 0;
    const step = line.stepSize && line.stepSize > 0 ? line.stepSize : 1;
    const steps = Math.ceil(qty / step);
    return steps * (line.stepCost ?? line.amount);
  }

  return line.amount;
}

/**
 * Motor de costeo configurable.
 * Costo Total = Directos + Indirectos Asignados + Terceros + Overhead + Contingencia
 */
export function calculateCosting(
  lines: CostLineInput[],
  drivers: DriverInput[],
  expectedVolume: number,
  contractMonths = 12,
): CostResult {
  const resolved = lines.map((line) => {
    const amount = resolveLineAmount(line, drivers);
    return { line, amount };
  });

  const sumBy = (pred: (l: CostLineInput) => boolean) =>
    resolved
      .filter(({ line }) => pred(line))
      .reduce((acc, { amount }) => acc + amount, 0);

  const directCost = sumBy((l) => l.nature === "direct");
  const indirectCost = sumBy((l) => l.nature === "indirect");
  const thirdPartyCost = sumBy((l) => l.nature === "third_party");
  const overheadCost = sumBy((l) => l.nature === "overhead");
  const contingencyCost = sumBy((l) => l.nature === "contingency");

  const totalCost =
    directCost +
    indirectCost +
    thirdPartyCost +
    overheadCost +
    contingencyCost;

  const oneTimeCost = resolved
    .filter(({ line }) => line.timing === "one_time" || line.frequency === "one_time")
    .reduce((acc, { amount }) => acc + amount, 0);

  const recurringMonthlyCost = resolved
    .filter(({ line }) => line.timing === "recurring" && line.frequency !== "one_time")
    .reduce((acc, { amount, line }) => acc + toMonthly(amount, line.frequency), 0);

  const annualCost = recurringMonthlyCost * 12 + oneTimeCost;
  const volume = expectedVolume > 0 ? expectedVolume : 1;
  const unitCost = totalCost / volume;
  const contractCost = recurringMonthlyCost * contractMonths + oneTimeCost;

  const composition: CostBreakdownItem[] = resolved.map(({ line, amount }) => ({
    id: line.id,
    label: line.label,
    category: line.category,
    nature: line.nature,
    timing: line.timing,
    amount: round2(amount),
    sharePct: totalCost > 0 ? round2((amount / totalCost) * 100) : 0,
    driverId: line.driverId,
    driverImpact:
      line.behavior === "variable" ||
      line.behavior === "semi_variable" ||
      line.behavior === "stepped"
        ? round2(amount)
        : undefined,
  }));

  const impactMap = new Map<string, number>();
  for (const item of composition) {
    if (!item.driverId || item.driverImpact == null) continue;
    impactMap.set(
      item.driverId,
      (impactMap.get(item.driverId) ?? 0) + item.driverImpact,
    );
  }

  const driverImpacts = [...impactMap.entries()].map(([driverId, impact]) => ({
    driverId,
    impact: round2(impact),
    sharePct: totalCost > 0 ? round2((impact / totalCost) * 100) : 0,
  }));

  return {
    totalCost: round2(totalCost),
    directCost: round2(directCost),
    indirectCost: round2(indirectCost),
    thirdPartyCost: round2(thirdPartyCost),
    overheadCost: round2(overheadCost),
    contingencyCost: round2(contingencyCost),
    oneTimeCost: round2(oneTimeCost),
    recurringMonthlyCost: round2(recurringMonthlyCost),
    annualCost: round2(annualCost),
    unitCost: round2(unitCost),
    contractCost: round2(contractCost),
    composition,
    driverImpacts,
  };
}
