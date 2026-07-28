import type { IndustryCode } from "@/domain/types";
import type { SolutionBlueprint, TechnicalResource } from "./types";
import { ensureArchitectureCompleteness } from "./architecture-coverage";

/**
 * Solo propone ESTRUCTURA (nombres, categorías, tipos, unidades).
 * Cantidades y costos quedan en 0 — el usuario debe capturarlos.
 */
function detectIndustry(text: string, hint?: IndustryCode | "auto"): IndustryCode {
  if (hint && hint !== "auto") return hint;
  const t = text.toLowerCase();
  if (
    /(seguro|insurance|póliza|poliza|telemática|telematics|claims|underwriting|siniestro)/i.test(
      t,
    )
  ) {
    return "auto_insurance_us";
  }
  if (
    /(logíst|logistic|entrega|delivery|última milla|ultima milla|fulfillment|ruta|fleet|flota)/i.test(
      t,
    )
  ) {
    return "logistics";
  }
  return "technology";
}

function structureResource(
  partial: Omit<
    TechnicalResource,
    | "id"
    | "editable"
    | "estimatedQuantity"
    | "unitCostEstimate"
    | "confidence"
    | "currency"
  > & { id: string; currency?: TechnicalResource["currency"] },
): TechnicalResource {
  return {
    ...partial,
    currency: partial.currency === "COP" ? "COP" : "USD",
    estimatedQuantity: 0,
    unitCostEstimate: 0,
    confidence: "low",
    editable: true,
    rationale: partial.rationale,
  };
}

function resourcesFor(industry: IndustryCode, text: string): TechnicalResource[] {
  // Cobertura completa la aporta ensureArchitectureCompleteness.
  // Aquí solo líneas extra detectadas en el texto.
  const lower = text.toLowerCase();
  const out: TechnicalResource[] = [];

  if (industry === "technology" && /mobile|ios|android|app nativ/.test(lower)) {
    out.push(
      structureResource({
        id: "res-extra-mobile",
        name: "Desarrollo mobile / apps",
        category: "Personal productivo",
        resourceType: "people",
        unit: "FTE",
        behavior: "fixed",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        rationale: "Mención de canal mobile en el alcance.",
      }),
    );
  }

  if (
    industry === "logistics" &&
    /cold chain|cadena de frío|cadena de frio|refriger/.test(lower)
  ) {
    out.push(
      structureResource({
        id: "res-extra-cold",
        name: "Cadena de frío / refrigeración",
        category: "Almacenamiento y fulfillment",
        resourceType: "infrastructure",
        unit: "mes",
        behavior: "fixed",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        rationale: "Mención de cadena de frío en el alcance.",
      }),
    );
  }

  if (
    industry === "auto_insurance_us" &&
    /telematic|uba|usage-based|ubi\b/.test(lower)
  ) {
    out.push(
      structureResource({
        id: "res-extra-telematics",
        name: "Telemática / UBI",
        category: "Software",
        resourceType: "software",
        unit: "póliza",
        behavior: "variable",
        nature: "third_party",
        timing: "recurring",
        frequency: "monthly",
        rationale: "Mención de telemática/UBI en el alcance.",
      }),
    );
  }

  return out;
}

function driversFor(industry: IndustryCode) {
  if (industry === "logistics") {
    return [
      {
        id: "d1",
        code: "deliveries",
        label: "Entregas",
        unit: "deliveries",
        quantity: 0,
        source: "",
        owner: "",
      },
      {
        id: "d2",
        code: "km",
        label: "Kilómetros",
        unit: "km",
        quantity: 0,
        source: "",
        owner: "",
      },
    ];
  }
  if (industry === "auto_insurance_us") {
    return [
      {
        id: "d1",
        code: "leads",
        label: "Leads",
        unit: "leads",
        quantity: 0,
        source: "",
        owner: "",
      },
      {
        id: "d2",
        code: "policies_bound",
        label: "Pólizas emitidas",
        unit: "policies",
        quantity: 0,
        source: "",
        owner: "",
      },
    ];
  }
  return [
    {
      id: "d1",
      code: "active_users",
      label: "Usuarios activos",
      unit: "seats",
      quantity: 0,
      source: "",
      owner: "",
    },
    {
      id: "d2",
      code: "integrations",
      label: "Integraciones",
      unit: "systems",
      quantity: 0,
      source: "",
      owner: "",
    },
  ];
}

export function analyzeWithHeuristic(input: {
  mode: "prompt" | "url";
  text: string;
  url?: string;
  industryHint?: IndustryCode | "auto";
}): SolutionBlueprint {
  const industry = detectIndustry(input.text, input.industryHint);
  const now = new Date().toISOString();
  const title =
    input.text
      .split(/[\n.]/)
      .map((s) => s.trim())
      .find((s) => s.length > 12)
      ?.slice(0, 80) ?? "";

  const { resources } = ensureArchitectureCompleteness(
    resourcesFor(industry, input.text),
    industry,
  );

  return {
    id: `sol-${Date.now()}`,
    title,
    summary: input.text.slice(0, 400),
    industry,
    useCase: "",
    segment: "",
    sourceType: input.mode,
    sourceText: input.text,
    sourceUrl: input.url,
    analysisMode: "heuristic",
    technicalCapabilities: [],
    resources,
    drivers: driversFor(industry),
    assumptions: [
      {
        id: "a1",
        code: "margin_floor",
        label: "Piso de margen bruto",
        value: "",
        unit: "ratio",
        isCritical: true,
        source: "",
      },
      {
        id: "a2",
        code: "horizon_months",
        label: "Horizonte del modelo (meses)",
        value: "",
        unit: "months",
        isCritical: true,
        source: "",
      },
    ],
    risks: [],
    openQuestions: [],
    createdAt: now,
    updatedAt: now,
  };
}
