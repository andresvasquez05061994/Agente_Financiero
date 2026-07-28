import type {
  CostBehavior,
  CostNature,
  CostTiming,
  Frequency,
  PricingMethod,
} from "@/domain/types";

export type ProjectCurrency = "USD" | "COP";

export const BEHAVIOR_OPTIONS: Array<{ value: CostBehavior; label: string }> = [
  { value: "fixed", label: "Fijo" },
  { value: "variable", label: "Variable" },
  { value: "semi_variable", label: "Semivariable" },
  { value: "stepped", label: "Escalonado" },
];

export const NATURE_OPTIONS: Array<{ value: CostNature; label: string }> = [
  { value: "direct", label: "Directo" },
  { value: "indirect", label: "Indirecto" },
  { value: "third_party", label: "Terceros" },
  { value: "overhead", label: "Overhead" },
  { value: "contingency", label: "Contingencia" },
];

export const TIMING_OPTIONS: Array<{ value: CostTiming; label: string }> = [
  { value: "one_time", label: "Único" },
  { value: "recurring", label: "Recurrente" },
];

export const FREQUENCY_OPTIONS: Array<{ value: Frequency; label: string }> = [
  { value: "one_time", label: "Una vez" },
  { value: "monthly", label: "Mensual" },
  { value: "quarterly", label: "Trimestral" },
  { value: "annual", label: "Anual" },
  { value: "per_unit", label: "Por unidad" },
  { value: "per_contract", label: "Por contrato" },
];

/** Métodos con UI completa en el editor de proyecto (v1). */
export const PRICING_METHOD_OPTIONS: Array<{
  value: PricingMethod;
  label: string;
}> = [
  { value: "cost_plus", label: "Cost-plus" },
  { value: "target_margin", label: "Margen objetivo" },
  { value: "hybrid_fixed_variable", label: "Híbrido fijo + variable" },
];

export const CURRENCY_OPTIONS: Array<{
  value: ProjectCurrency;
  label: string;
}> = [
  { value: "USD", label: "USD — Dólar estadounidense" },
  { value: "COP", label: "COP — Peso colombiano" },
];

/** Categorías canónicas de costeo (lista en grilla). */
export const CATEGORY_OPTIONS: string[] = [
  "Personal productivo",
  "Software",
  "Infraestructura",
  "Integraciones",
  "Seguridad",
  "Datos",
  "Operaciones",
  "Terceros",
  "Preventa e implementación",
  "QA y soporte técnico",
  "Overhead",
  "Contingencia",
  "Flota",
  "Combustible o energía",
  "Almacenamiento y fulfillment",
  "Mano de obra operativa",
  "Adquisición",
  "Claims handling",
  "Reaseguro / protección de riesgo",
];

/** Unidades de medida frecuentes (lista en grilla). */
export const UNIT_OPTIONS: string[] = [
  "FTE",
  "horas",
  "mes",
  "año",
  "licencia",
  "usuario",
  "integración",
  "unidad",
  "vehículo",
  "km",
  "m2",
  "entrega",
  "lead",
  "póliza",
  "reclamo",
  "USD",
  "COP",
];

export const INDUSTRY_OPTIONS = [
  { value: "technology", label: "Tecnología" },
  { value: "logistics", label: "Logística y entregas" },
  { value: "auto_insurance_us", label: "Seguros de vehículos (EE.UU.)" },
] as const;

/** Tipo de costo en la grilla (mapea a behavior). */
export const TYPE_OPTIONS = BEHAVIOR_OPTIONS;

export function labelBehavior(v: CostBehavior): string {
  return BEHAVIOR_OPTIONS.find((o) => o.value === v)?.label ?? v;
}

export function labelNature(v: CostNature): string {
  return NATURE_OPTIONS.find((o) => o.value === v)?.label ?? v;
}

export function resourceCurrency(
  currency: string | undefined | null,
  fallback: ProjectCurrency = "USD",
): ProjectCurrency {
  if (currency === "COP" || currency === "USD") return currency;
  return fallback;
}
