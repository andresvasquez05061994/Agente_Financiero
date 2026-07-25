/** Dominio Meridian — tipos canónicos de costing / pricing / escenarios */

export type IndustryCode = "technology" | "logistics" | "auto_insurance_us";

export type TemplateStatus = "draft" | "active" | "archived" | "approved" | "locked";

export type CostBehavior =
  | "fixed"
  | "variable"
  | "semi_variable"
  | "stepped";

export type CostNature =
  | "direct"
  | "indirect"
  | "third_party"
  | "overhead"
  | "contingency";

export type CostTiming = "one_time" | "recurring";

export type Frequency =
  | "one_time"
  | "monthly"
  | "quarterly"
  | "annual"
  | "per_unit"
  | "per_contract";

export type PricingMethod =
  | "cost_plus"
  | "target_margin"
  | "package"
  | "volume"
  | "sla"
  | "complexity"
  | "risk"
  | "hybrid_fixed_variable";

export type ScenarioKind =
  | "base"
  | "conservative"
  | "optimistic"
  | "aggressive_commercial"
  | "custom";

export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export type RoleCode =
  | "admin"
  | "financial_engineer"
  | "sales"
  | "viewer";

export interface CostLineInput {
  id: string;
  category: string;
  subcategory?: string;
  label: string;
  amount: number;
  behavior: CostBehavior;
  nature: CostNature;
  timing: CostTiming;
  frequency: Frequency;
  unit?: string;
  driverId?: string;
  driverQuantity?: number;
  ratePerDriver?: number;
  fixedPortion?: number;
  variablePortion?: number;
  stepSize?: number;
  stepCost?: number;
  notes?: string;
}

export interface DriverInput {
  id: string;
  code: string;
  label: string;
  unit: string;
  quantity: number;
  source?: string;
  owner?: string;
}

export interface AssumptionItemInput {
  id: string;
  code: string;
  label: string;
  value: number | string | boolean;
  unit?: string;
  source?: string;
  owner?: string;
  isCritical?: boolean;
}

export interface AssumptionSetInput {
  id: string;
  name: string;
  isActive: boolean;
  items: AssumptionItemInput[];
}

export interface DiscountInput {
  id: string;
  label: string;
  type: "percent" | "absolute";
  value: number;
  mode: "automatic" | "manual";
  requiresApproval?: boolean;
}

export interface PricingConfigInput {
  method: PricingMethod;
  markup?: number;
  targetMargin?: number;
  listPriceOverride?: number;
  fixedFee?: number;
  variableRate?: number;
  volumeTiers?: Array<{ minQty: number; maxQty?: number; unitPrice: number }>;
  slaUplift?: number;
  complexityUplift?: number;
  riskUplift?: number;
  discounts: DiscountInput[];
  marginFloor: number;
  discountCeiling: number;
  roundingRule: "none" | "nearest_1" | "nearest_10" | "nearest_100" | "commercial_99";
  expectedVolume: number;
  contractMonths?: number;
}

export interface ScenarioDelta {
  driverOverrides?: Record<string, number>;
  costOverrides?: Record<string, number>;
  pricingOverrides?: Partial<PricingConfigInput>;
  assumptionOverrides?: Record<string, number | string | boolean>;
}

export interface ScenarioInput {
  id: string;
  kind: ScenarioKind;
  name: string;
  deltas: ScenarioDelta;
}

export interface CostBreakdownItem {
  id: string;
  label: string;
  category: string;
  nature: CostNature;
  timing: CostTiming;
  amount: number;
  sharePct: number;
  driverId?: string;
  driverImpact?: number;
}

export interface CostResult {
  totalCost: number;
  directCost: number;
  indirectCost: number;
  thirdPartyCost: number;
  overheadCost: number;
  contingencyCost: number;
  oneTimeCost: number;
  recurringMonthlyCost: number;
  annualCost: number;
  unitCost: number;
  contractCost: number;
  composition: CostBreakdownItem[];
  driverImpacts: Array<{ driverId: string; impact: number; sharePct: number }>;
}

export interface PricingWaterfallStep {
  label: string;
  amount: number;
  delta: number;
}

export interface PricingResult {
  listPrice: number;
  netPrice: number;
  effectiveDiscountPct: number;
  grossMargin: number;
  grossMarginPct: number;
  contributionMargin: number;
  contributionMarginPct: number;
  operatingMargin: number;
  operatingMarginPct: number;
  breakEvenVolume: number | null;
  paybackMonths: number | null;
  discountHeadroomPct: number;
  waterfall: PricingWaterfallStep[];
  requiresApproval: boolean;
  approvalReasons: string[];
}

export interface ModelKpis {
  totalCost: number;
  unitCost: number;
  listPrice: number;
  netPrice: number;
  grossMarginPct: number;
  contributionMarginPct: number;
  operatingMarginPct: number;
  effectiveDiscountPct: number;
  breakEvenVolume: number | null;
  paybackMonths: number | null;
  customerProfitability: number;
  packageProfitability: number;
  vsPreviousVersionPct: number | null;
  vsBaseScenarioPct: number | null;
}
