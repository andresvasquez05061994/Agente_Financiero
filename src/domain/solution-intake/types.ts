import { z } from "zod";
import type {
  CostBehavior,
  CostNature,
  CostTiming,
  Frequency,
  IndustryCode,
} from "@/domain/types";

export const TechnicalResourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  subcategory: z.string().optional(),
  resourceType: z.enum([
    "people",
    "infrastructure",
    "software",
    "third_party",
    "data",
    "operations",
    "risk_technical",
    "overhead",
    "other",
  ]),
  unit: z.string(),
  /** Moneda del concepto (USD | COP). */
  currency: z.enum(["USD", "COP"]).default("USD"),
  estimatedQuantity: z.number().nonnegative(),
  unitCostEstimate: z.number().nonnegative(),
  behavior: z.enum([
    "fixed",
    "variable",
    "semi_variable",
    "stepped",
  ]) satisfies z.ZodType<CostBehavior>,
  nature: z.enum([
    "direct",
    "indirect",
    "third_party",
    "overhead",
    "contingency",
  ]) satisfies z.ZodType<CostNature>,
  timing: z.enum(["one_time", "recurring"]) satisfies z.ZodType<CostTiming>,
  frequency: z.enum([
    "one_time",
    "monthly",
    "quarterly",
    "annual",
    "per_unit",
    "per_contract",
  ]) satisfies z.ZodType<Frequency>,
  driverCode: z.string().optional(),
  confidence: z.enum(["high", "medium", "low"]),
  rationale: z.string(),
  sourceHint: z.string().optional(),
  editable: z.boolean().default(true),
});

export const SolutionDriverSchema = z.object({
  id: z.string(),
  code: z.string(),
  label: z.string(),
  unit: z.string(),
  quantity: z.number().nonnegative(),
  source: z.string().optional(),
  owner: z.string().optional(),
});

export const SolutionAssumptionSchema = z.object({
  id: z.string(),
  code: z.string(),
  label: z.string(),
  value: z.union([z.number(), z.string(), z.boolean()]),
  unit: z.string().optional(),
  isCritical: z.boolean().default(false),
  source: z.string().optional(),
});

export const SolutionBlueprintSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  industry: z.enum([
    "technology",
    "logistics",
    "auto_insurance_us",
  ]) satisfies z.ZodType<IndustryCode>,
  useCase: z.string(),
  segment: z.string().optional(),
  sourceType: z.enum(["prompt", "url"]),
  sourceText: z.string(),
  sourceUrl: z.string().optional(),
  analysisMode: z.enum(["ai", "heuristic"]),
  technicalCapabilities: z.array(z.string()),
  resources: z.array(TechnicalResourceSchema),
  drivers: z.array(SolutionDriverSchema),
  assumptions: z.array(SolutionAssumptionSchema),
  risks: z.array(z.string()),
  openQuestions: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type TechnicalResource = z.infer<typeof TechnicalResourceSchema>;
export type SolutionDriver = z.infer<typeof SolutionDriverSchema>;
export type SolutionAssumption = z.infer<typeof SolutionAssumptionSchema>;
export type SolutionBlueprint = z.infer<typeof SolutionBlueprintSchema>;

export interface AnalyzeSolutionRequest {
  mode: "prompt" | "url";
  prompt?: string;
  url?: string;
  industryHint?: IndustryCode | "auto";
}

export interface AnalyzeSolutionResponse {
  blueprint: SolutionBlueprint;
  warnings: string[];
}
