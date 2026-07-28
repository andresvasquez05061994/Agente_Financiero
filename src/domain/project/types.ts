import type {
  IndustryCode,
  PricingConfigInput,
} from "@/domain/types";
import type {
  SolutionBlueprint,
  TechnicalResource,
} from "@/domain/solution-intake/types";
import { assessArchitectureCoverage } from "@/domain/solution-intake/architecture-coverage";
import {
  resourceCurrency,
  type ProjectCurrency,
} from "@/lib/costing-labels";

/** Proyecto de consultoría: solo datos ingresados o confirmados por el usuario. */
export interface UserProject {
  id: string;
  title: string;
  clientName: string;
  opportunityName: string;
  industry: IndustryCode | "";
  /** Fallback legacy; la moneda operativa vive en cada concepto. */
  currency: ProjectCurrency;
  useCase: string;
  segment: string;
  description: string;
  sourceType: "prompt" | "url" | "blank";
  sourceText: string;
  sourceUrl?: string;
  analysisMode: "ai" | "heuristic" | "manual";
  technicalCapabilities: string[];
  resources: SolutionBlueprint["resources"];
  drivers: SolutionBlueprint["drivers"];
  assumptions: SolutionBlueprint["assumptions"];
  risks: string[];
  openQuestions: string[];
  /** Parámetros de pricing definidos por el usuario (vacío hasta que los complete). */
  pricing: PricingConfigInput | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectValidation {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export function normalizeResource(
  r: TechnicalResource,
  fallback: ProjectCurrency = "USD",
): TechnicalResource {
  return {
    ...r,
    currency: resourceCurrency(r.currency, fallback),
    name: r.name ?? "",
    category: r.category ?? "",
    unit: r.unit ?? "",
    estimatedQuantity: Number(r.estimatedQuantity) || 0,
    unitCostEstimate: Number(r.unitCostEstimate) || 0,
  };
}

export function projectCurrencies(project: UserProject): ProjectCurrency[] {
  const set = new Set(
    project.resources.map((r) =>
      resourceCurrency(r.currency, project.currency || "USD"),
    ),
  );
  return Array.from(set);
}

/** Moneda consolidada si todos los conceptos coinciden. */
export function consolidatedCurrency(
  project: UserProject,
): ProjectCurrency | null {
  const currencies = projectCurrencies(project);
  return currencies.length === 1 ? currencies[0]! : null;
}

export function createBlankProject(partial?: Partial<UserProject>): UserProject {
  const now = new Date().toISOString();
  return {
    id: `proj-${Date.now()}`,
    title: "",
    clientName: "",
    opportunityName: "",
    industry: "",
    currency: "USD",
    useCase: "",
    segment: "",
    description: "",
    sourceType: "blank",
    sourceText: "",
    analysisMode: "manual",
    technicalCapabilities: [],
    resources: [],
    drivers: [],
    assumptions: [],
    risks: [],
    openQuestions: [],
    pricing: null,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

export function blueprintToProject(blueprint: SolutionBlueprint): UserProject {
  return {
    id: blueprint.id.startsWith("sol-")
      ? blueprint.id.replace(/^sol-/, "proj-")
      : `proj-${Date.now()}`,
    title: blueprint.title,
    clientName: "",
    opportunityName: "",
    industry: blueprint.industry,
    currency: "USD",
    useCase: blueprint.useCase,
    segment: blueprint.segment ?? "",
    description: blueprint.summary,
    sourceType: blueprint.sourceType,
    sourceText: blueprint.sourceText,
    sourceUrl: blueprint.sourceUrl,
    analysisMode: blueprint.analysisMode,
    technicalCapabilities: blueprint.technicalCapabilities,
    resources: blueprint.resources.map((r) =>
      normalizeResource({
        ...r,
        estimatedQuantity: r.estimatedQuantity,
        unitCostEstimate: r.unitCostEstimate,
        currency: r.currency ?? "USD",
      }),
    ),
    drivers: blueprint.drivers,
    assumptions: blueprint.assumptions,
    risks: blueprint.risks,
    openQuestions: blueprint.openQuestions,
    pricing: null,
    createdAt: blueprint.createdAt,
    updatedAt: blueprint.updatedAt,
  };
}

export function validateProjectForCosting(project: UserProject): ProjectValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!project.title.trim()) errors.push("Indica el nombre del proyecto.");
  if (!project.clientName.trim()) errors.push("Indica el cliente.");
  if (!project.industry) errors.push("Selecciona la industria.");
  if (!project.resources.length) {
    errors.push("Agrega al menos un concepto de costo.");
  }

  for (const r of project.resources) {
    const label = r.name.trim() || "sin nombre";
    if (!r.name.trim()) errors.push("Hay conceptos sin nombre.");
    if (!r.category.trim()) {
      errors.push(`Concepto "${label}": falta categoría.`);
    }
    if (!resourceCurrency(r.currency, project.currency || "USD")) {
      errors.push(`Concepto "${label}": falta moneda.`);
    }
    if (!r.unit.trim()) {
      errors.push(`Concepto "${label}": falta unidad de medida.`);
    }
    if (r.estimatedQuantity <= 0) {
      errors.push(`Concepto "${label}": unidades deben ser > 0.`);
    }
    if (r.unitCostEstimate <= 0) {
      errors.push(`Concepto "${label}": costo debe ser > 0.`);
    }
    if (!r.frequency) {
      errors.push(`Concepto "${label}": falta frecuencia.`);
    }
    if (!r.behavior) {
      errors.push(`Concepto "${label}": falta tipo.`);
    }
  }

  for (const d of project.drivers) {
    if (!d.code.trim() || !d.label.trim()) {
      errors.push("Hay drivers incompletos.");
    }
  }

  if (project.industry) {
    const coverage = assessArchitectureCoverage(
      project.resources,
      project.industry,
    );
    for (const missing of coverage.missingCritical) {
      errors.push(`Falta dominio crítico: ${missing.label}.`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function validateProjectForPricing(project: UserProject): ProjectValidation {
  const base = validateProjectForCosting(project);
  const errors = [...base.errors];
  const warnings = [...base.warnings];

  if (project.resources.length && !consolidatedCurrency(project)) {
    errors.push(
      "Los conceptos deben compartir la misma moneda para pricing consolidado.",
    );
  }

  if (!project.pricing) {
    errors.push("Define pricing (método, volumen, margen).");
  } else {
    if (project.pricing.expectedVolume <= 0) {
      errors.push("Volumen esperado requerido.");
    }
    if (
      project.pricing.method === "cost_plus" &&
      (project.pricing.markup == null || project.pricing.markup < 0)
    ) {
      errors.push("Markup requerido.");
    }
    if (
      project.pricing.method === "target_margin" &&
      (project.pricing.targetMargin == null ||
        project.pricing.targetMargin <= 0 ||
        project.pricing.targetMargin >= 1)
    ) {
      errors.push("Margen objetivo inválido (0–1).");
    }
    if (project.pricing.method === "hybrid_fixed_variable") {
      if (project.pricing.fixedFee == null || project.pricing.fixedFee < 0) {
        errors.push("Fee fijo requerido.");
      }
      if (
        project.pricing.variableRate == null ||
        project.pricing.variableRate < 0
      ) {
        errors.push("Tarifa variable requerida.");
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
