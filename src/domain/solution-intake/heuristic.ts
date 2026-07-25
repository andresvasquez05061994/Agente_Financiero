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
    "id" | "editable" | "estimatedQuantity" | "unitCostEstimate" | "confidence"
  > & { id: string },
): TechnicalResource {
  return {
    ...partial,
    estimatedQuantity: 0,
    unitCostEstimate: 0,
    confidence: "low",
    editable: true,
    rationale: `${partial.rationale} Completa cantidad y costo unitario con datos reales.`,
  };
}

function resourcesFor(industry: IndustryCode, text: string): TechnicalResource[] {
  const lower = text.toLowerCase();
  const out: TechnicalResource[] = [];

  if (industry === "technology") {
    out.push(
      structureResource({
        id: "res-1",
        name: "Personal de desarrollo / producto",
        category: "Personal productivo",
        resourceType: "people",
        unit: "FTE",
        behavior: "fixed",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        driverCode: "active_users",
        rationale: "Estructura típica detectada para soluciones de software.",
      }),
    );
    if (/implement|onboard|despliegue|rollout/.test(lower)) {
      out.push(
        structureResource({
          id: "res-2",
          name: "Implementación / onboarding",
          category: "Preventa e implementación",
          resourceType: "people",
          unit: "hours",
          behavior: "variable",
          nature: "direct",
          timing: "one_time",
          frequency: "one_time",
          driverCode: "impl_hours",
          rationale: "Mención de implementación en la descripción.",
        }),
      );
    }
    if (/cloud|aws|azure|gcp|infra/.test(lower)) {
      out.push(
        structureResource({
          id: "res-3",
          name: "Cloud e infraestructura",
          category: "Cloud e infraestructura",
          resourceType: "infrastructure",
          unit: "USD/month",
          behavior: "semi_variable",
          nature: "third_party",
          timing: "recurring",
          frequency: "monthly",
          rationale: "Mención de cloud/infraestructura.",
        }),
      );
    }
    if (/integr|api|erp|crm/.test(lower)) {
      out.push(
        structureResource({
          id: "res-4",
          name: "Integraciones",
          category: "Software de terceros",
          resourceType: "software",
          unit: "systems",
          behavior: "stepped",
          nature: "third_party",
          timing: "recurring",
          frequency: "monthly",
          driverCode: "integrations",
          rationale: "Mención de integraciones/API.",
        }),
      );
    }
  }

  if (industry === "logistics") {
    out.push(
      structureResource({
        id: "res-1",
        name: "Mano de obra operativa",
        category: "Mano de obra operativa",
        resourceType: "people",
        unit: "deliveries",
        behavior: "variable",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        driverCode: "deliveries",
        rationale: "Estructura operativa de entregas.",
      }),
      structureResource({
        id: "res-2",
        name: "Flota",
        category: "Flota",
        resourceType: "operations",
        unit: "vehicles",
        behavior: "fixed",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        rationale: "Capacidad de flota a dimensionar por el usuario.",
      }),
    );
    if (/combustible|fuel|energ/.test(lower)) {
      out.push(
        structureResource({
          id: "res-3",
          name: "Combustible / energía",
          category: "Combustible o energía",
          resourceType: "operations",
          unit: "km",
          behavior: "variable",
          nature: "direct",
          timing: "recurring",
          frequency: "monthly",
          driverCode: "km",
          rationale: "Mención de combustible/energía.",
        }),
      );
    }
  }

  if (industry === "auto_insurance_us") {
    out.push(
      structureResource({
        id: "res-1",
        name: "Adquisición (OPEX)",
        category: "Adquisición",
        resourceType: "operations",
        unit: "leads",
        behavior: "variable",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        driverCode: "leads",
        rationale: "OPEX de adquisición — separado del costo técnico del riesgo.",
      }),
      structureResource({
        id: "res-2",
        name: "Costo técnico del riesgo (proxy configurable)",
        category: "Reaseguro / protección de riesgo",
        resourceType: "risk_technical",
        unit: "policies",
        behavior: "variable",
        nature: "third_party",
        timing: "recurring",
        frequency: "monthly",
        driverCode: "policies_bound",
        rationale:
          "Estructura TECH_RISK. No se asume regulación. Captura tus supuestos.",
      }),
    );
  }

  if (!out.length) {
    out.push(
      structureResource({
        id: "res-1",
        name: "Recurso principal (definir)",
        category: "General",
        resourceType: "other",
        unit: "USD",
        behavior: "fixed",
        nature: "direct",
        timing: "recurring",
        frequency: "monthly",
        rationale: "Línea base para que captures el costo real.",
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
        source: "Captura del usuario",
        owner: "",
      },
      {
        id: "d2",
        code: "km",
        label: "Kilómetros",
        unit: "km",
        quantity: 0,
        source: "Captura del usuario",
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
        source: "Captura del usuario",
        owner: "",
      },
      {
        id: "d2",
        code: "policies_bound",
        label: "Pólizas emitidas",
        unit: "policies",
        quantity: 0,
        source: "Captura del usuario",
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
      source: "Captura del usuario",
      owner: "",
    },
    {
      id: "d2",
      code: "integrations",
      label: "Integraciones",
      unit: "systems",
      quantity: 0,
      source: "Captura del usuario",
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
        source: "Captura del usuario",
      },
      {
        id: "a2",
        code: "horizon_months",
        label: "Horizonte del modelo (meses)",
        value: "",
        unit: "months",
        isCritical: true,
        source: "Captura del usuario",
      },
    ],
    risks: [
      "Esta salida solo propone estructura arquitectónica. No contiene costos ni volúmenes reales.",
      "Valida cada dominio crítico antes de emitir pricing: un hueco distorsiona el margen.",
    ],
    openQuestions: [
      "Completa cantidades y costos unitarios con evidencia del proyecto.",
      "Define volumen esperado y parámetros de pricing antes de cotizar.",
      "Confirma exclusiones explícitas de cualquier dominio marcado como opcional.",
    ],
    createdAt: now,
    updatedAt: now,
  };
}
