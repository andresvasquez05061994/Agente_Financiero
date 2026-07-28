import type {
  IndustryCode,
  PricingConfigInput,
} from "@/domain/types";
import type { SolutionBlueprint } from "@/domain/solution-intake/types";
import { assessArchitectureCoverage } from "@/domain/solution-intake/architecture-coverage";
import type { ProjectCurrency } from "@/lib/costing-labels";

/** Proyecto de consultoría: solo datos ingresados o confirmados por el usuario. */
export interface UserProject {
  id: string;
  title: string;
  clientName: string;
  opportunityName: string;
  industry: IndustryCode | "";
  /** Moneda de trabajo del modelo de costeo/pricing. */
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
    resources: blueprint.resources.map((r) => ({
      ...r,
      // La IA solo propone estructura; montos quedan en 0 hasta captura del usuario
      estimatedQuantity: r.estimatedQuantity,
      unitCostEstimate: r.unitCostEstimate,
    })),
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
  if (!project.currency) errors.push("Selecciona la moneda (USD o COP).");
  if (!project.resources.length) {
    errors.push("Agrega al menos un recurso de costo.");
  }

  for (const r of project.resources) {
    if (!r.name.trim()) errors.push("Hay recursos sin nombre.");
    if (!r.unit.trim()) errors.push(`Recurso "${r.name || "sin nombre"}": falta unidad.`);
    if (r.estimatedQuantity <= 0) {
      errors.push(`Recurso "${r.name}": la cantidad debe ser ingresada por ti (> 0).`);
    }
    if (r.unitCostEstimate < 0) {
      errors.push(`Recurso "${r.name}": el costo unitario no puede ser negativo.`);
    }
    // unitCostEstimate === 0 is allowed only if user explicitly set it; warn
    if (r.unitCostEstimate === 0) {
      warnings.push(`Recurso "${r.name}": costo unitario en 0. Confirma si es intencional.`);
    }
  }

  for (const d of project.drivers) {
    if (!d.code.trim() || !d.label.trim()) {
      errors.push("Hay drivers incompletos (código/label).");
    }
  }

  if (project.industry) {
    const coverage = assessArchitectureCoverage(
      project.resources,
      project.industry,
    );
    for (const missing of coverage.missingCritical) {
      errors.push(
        `Falta dominio crítico de arquitectura: ${missing.label}. Cotizar sin esto impacta el negocio.`,
      );
    }
    if (coverage.missingOptional.length) {
      warnings.push(
        `Dominios opcionales sin cubrir: ${coverage.missingOptional.map((m) => m.label).join(", ")}.`,
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function validateProjectForPricing(project: UserProject): ProjectValidation {
  const base = validateProjectForCosting(project);
  const errors = [...base.errors];
  const warnings = [...base.warnings];

  if (!project.pricing) {
    errors.push("Define la estrategia de pricing (método, volumen, piso de margen).");
  } else {
    if (project.pricing.expectedVolume <= 0) {
      errors.push("El volumen esperado debe ser ingresado (> 0).");
    }
    if (
      project.pricing.method === "cost_plus" &&
      (project.pricing.markup == null || project.pricing.markup < 0)
    ) {
      errors.push("Indica el markup para cost-plus.");
    }
    if (
      project.pricing.method === "target_margin" &&
      (project.pricing.targetMargin == null ||
        project.pricing.targetMargin <= 0 ||
        project.pricing.targetMargin >= 1)
    ) {
      errors.push("Indica un margen objetivo entre 0 y 1 (ej. 0.35).");
    }
    if (!project.assumptions.some((a) => a.isCritical)) {
      warnings.push("No hay supuestos marcados como críticos.");
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
