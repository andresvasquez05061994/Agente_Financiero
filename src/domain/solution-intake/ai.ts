import { SolutionBlueprintSchema, type SolutionBlueprint } from "./types";
import type { IndustryCode } from "@/domain/types";
import { analyzeWithHeuristic } from "./heuristic";
import {
  architectureChecklistForPrompt,
  ensureArchitectureCompleteness,
} from "./architecture-coverage";

const SYSTEM_PROMPT = `Eres un Solution Architect + Lead Cost Engineer de consultoría senior.
Tu salida es una ESTRUCTURA DE COSTEO COMPLETA por categorías. Está prohibido entregar una plantilla básica o incompleta.

REGLA ESTRICTA: debes cubrir TODOS los dominios del checklist de la industria. Si omites uno, el modelo es inválido.
Prefiere una línea de más (editable, monto 0) que un hueco.

Cubre end-to-end: build, integrate, secure, run, support, data, vendors, enablement, overhead, contingencia.
Diferencia one-time vs recurring; directo vs indirecto; propio vs tercero.
Asigna category con taxonomía consistente (Personal productivo, Software, Infraestructura, Integraciones, Seguridad, Datos, Operaciones, Terceros, Preventa e implementación, Overhead, Contingencia, y categorías específicas de industria).

NÚMEROS: estimatedQuantity=0, unitCostEstimate=0, drivers.quantity=0, assumptions.value="" salvo cifra explícita del usuario.
currency por recurso: "USD" o "COP" (elige según contexto geográfico del texto; default USD).
Rationale: justificación arquitectónica breve (por qué existe la línea).

Industria: technology | logistics | auto_insurance_us
Responde SOLO JSON válido. Sin markdown.`;

function buildUserPrompt(text: string, industryHint?: IndustryCode | "auto") {
  const checklist =
    industryHint && industryHint !== "auto"
      ? architectureChecklistForPrompt(industryHint)
      : [
          "Si industry=technology:",
          architectureChecklistForPrompt("technology"),
          "",
          "Si industry=logistics:",
          architectureChecklistForPrompt("logistics"),
          "",
          "Si industry=auto_insurance_us:",
          architectureChecklistForPrompt("auto_insurance_us"),
        ].join("\n");

  return `Industria sugerida: ${industryHint ?? "auto"}

Debes producir un mapeo COMPLETO de conceptos de costeo por categoría.
Checklist OBLIGATORIO según la industria detectada (al menos una línea por ítem; montos en 0):
${checklist}

Si el texto menciona componentes adicionales (partners, módulos, canales, geografías), agrégalos como líneas extra.
No inventes montos. Incluye currency en cada recurso (USD|COP).

Contenido:
"""
${text.slice(0, 12000)}
"""

Devuelve JSON con esta forma exacta:
{
  "title": string,
  "summary": string,
  "industry": "technology"|"logistics"|"auto_insurance_us",
  "useCase": string,
  "segment": string,
  "technicalCapabilities": string[],
  "resources": [{
    "id": string,
    "name": string,
    "category": string,
    "subcategory": string|null,
    "resourceType": "people"|"infrastructure"|"software"|"third_party"|"data"|"operations"|"risk_technical"|"overhead"|"other",
    "unit": string,
    "currency": "USD"|"COP",
    "estimatedQuantity": 0,
    "unitCostEstimate": 0,
    "behavior": "fixed"|"variable"|"semi_variable"|"stepped",
    "nature": "direct"|"indirect"|"third_party"|"overhead"|"contingency",
    "timing": "one_time"|"recurring",
    "frequency": "one_time"|"monthly"|"quarterly"|"annual"|"per_unit"|"per_contract",
    "driverCode": string|null,
    "confidence": "high"|"medium"|"low",
    "rationale": string,
    "sourceHint": string|null,
    "editable": true
  }],
  "drivers": [{
    "id": string, "code": string, "label": string, "unit": string,
    "quantity": 0, "source": "", "owner": ""
  }],
  "assumptions": [{
    "id": string, "code": string, "label": string,
    "value": "", "unit": string|null,
    "isCritical": boolean, "source": string|null
  }],
  "risks": string[],
  "openQuestions": string[]
}`;
}

function extractJson(content: string): unknown {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) return JSON.parse(fenced[1].trim());
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("No JSON parseable");
  }
}

function normalizeResources(resources: unknown[]): unknown[] {
  return resources.map((item, idx) => {
    const r = (item ?? {}) as Record<string, unknown>;
    return {
      id: String(r.id ?? `res-${idx + 1}`),
      name: String(r.name ?? `Recurso ${idx + 1}`),
      category: String(r.category ?? "General"),
      subcategory: r.subcategory == null ? undefined : String(r.subcategory),
      resourceType: String(r.resourceType ?? "other"),
      unit: String(r.unit ?? "USD"),
      currency: r.currency === "COP" ? "COP" : "USD",
      // Nunca aceptar montos inventados por el modelo
      estimatedQuantity: 0,
      unitCostEstimate: 0,
      behavior: String(r.behavior ?? "fixed"),
      nature: String(r.nature ?? "direct"),
      timing: String(r.timing ?? "recurring"),
      frequency: String(r.frequency ?? "monthly"),
      driverCode: r.driverCode == null || r.driverCode === ""
        ? undefined
        : String(r.driverCode),
      confidence: "low",
      rationale: String(r.rationale ?? "").trim() || "Estructura",
      sourceHint: r.sourceHint == null ? undefined : String(r.sourceHint),
      editable: true,
    };
  });
}

function toBlueprint(
  raw: Record<string, unknown>,
  input: {
    mode: "prompt" | "url";
    text: string;
    url?: string;
  },
): SolutionBlueprint | null {
  const now = new Date().toISOString();
  const candidate = {
    id: `sol-${Date.now()}`,
    title: String(raw.title ?? "Solución analizada"),
    summary: String(raw.summary ?? ""),
    industry: raw.industry ?? "technology",
    useCase: String(raw.useCase ?? raw.title ?? "Caso"),
    segment: raw.segment ? String(raw.segment) : "Por definir",
    sourceType: input.mode,
    sourceText: input.text,
    sourceUrl: input.url,
    analysisMode: "ai" as const,
    technicalCapabilities: Array.isArray(raw.technicalCapabilities)
      ? raw.technicalCapabilities.map(String)
      : [],
    resources: Array.isArray(raw.resources)
      ? normalizeResources(raw.resources)
      : [],
    drivers: Array.isArray(raw.drivers)
      ? raw.drivers.map((d, idx) => {
          const row = (d ?? {}) as Record<string, unknown>;
          return {
            id: String(row.id ?? `d-${idx + 1}`),
            code: String(row.code ?? `driver_${idx + 1}`),
            label: String(row.label ?? row.code ?? `Driver ${idx + 1}`),
            unit: String(row.unit ?? "units"),
            quantity: 0,
            source: "",
            owner: row.owner == null ? "" : String(row.owner),
          };
        })
      : [],
    assumptions: Array.isArray(raw.assumptions)
      ? raw.assumptions.map((a, idx) => {
          const row = (a ?? {}) as Record<string, unknown>;
          const rawValue = row.value;
          // Solo conservar valor si el usuario lo escribió en el texto fuente
          const fromUserText =
            rawValue !== "" &&
            rawValue != null &&
            String(input.text).includes(String(rawValue));
          return {
            id: String(row.id ?? `a-${idx + 1}`),
            code: String(row.code ?? `assumption_${idx + 1}`),
            label: String(row.label ?? row.code ?? `Supuesto ${idx + 1}`),
            value: fromUserText ? (rawValue as string | number | boolean) : "",
            unit: row.unit == null ? undefined : String(row.unit),
            isCritical: Boolean(row.isCritical),
            source: "",
          };
        })
      : [],
    risks: Array.isArray(raw.risks) ? raw.risks.map(String) : [],
    openQuestions: Array.isArray(raw.openQuestions)
      ? raw.openQuestions.map(String)
      : [],
    createdAt: now,
    updatedAt: now,
  };

  const validated = SolutionBlueprintSchema.safeParse(candidate);
  return validated.success ? validated.data : null;
}

async function callChatCompletions(opts: {
  endpoint: string;
  apiKey: string;
  model: string;
  text: string;
  industryHint?: IndustryCode | "auto";
  providerLabel: string;
}): Promise<{ content: string } | { error: string }> {
  const response = await fetch(opts.endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: opts.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: buildUserPrompt(opts.text, opts.industryHint),
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    return {
      error: `${opts.providerLabel} falló (${response.status}): ${errText.slice(0, 240)}`,
    };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return { error: `${opts.providerLabel}: respuesta vacía` };
  return { content };
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.MISTRAL_API_KEY || process.env.OPENAI_API_KEY);
}

function hardenBlueprintArchitecture(blueprint: SolutionBlueprint): {
  blueprint: SolutionBlueprint;
  warnings: string[];
} {
  const { resources } = ensureArchitectureCompleteness(
    blueprint.resources,
    blueprint.industry,
  );

  return {
    blueprint: {
      ...blueprint,
      resources,
      openQuestions: [],
      risks: [],
      updatedAt: new Date().toISOString(),
    },
    warnings: [],
  };
}

/** Análisis con Mistral (prioridad) u OpenAI; fallback heurístico. */
export async function analyzeWithAI(input: {
  mode: "prompt" | "url";
  text: string;
  url?: string;
  industryHint?: IndustryCode | "auto";
}): Promise<{ blueprint: SolutionBlueprint; warnings: string[] }> {
  const mistralKey = process.env.MISTRAL_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!mistralKey && !openaiKey) {
    const hardened = hardenBlueprintArchitecture(analyzeWithHeuristic(input));
    return {
      blueprint: hardened.blueprint,
      warnings: [],
    };
  }

  const providers: Array<{
    endpoint: string;
    apiKey: string;
    model: string;
    providerLabel: string;
  }> = [];

  if (mistralKey) {
    providers.push({
      endpoint: "https://api.mistral.ai/v1/chat/completions",
      apiKey: mistralKey,
      model: process.env.MISTRAL_MODEL || "mistral-small-latest",
      providerLabel: "Mistral",
    });
  }
  if (openaiKey) {
    providers.push({
      endpoint: "https://api.openai.com/v1/chat/completions",
      apiKey: openaiKey,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      providerLabel: "OpenAI",
    });
  }

  const errors: string[] = [];

  for (const provider of providers) {
    const result = await callChatCompletions({
      ...provider,
      text: input.text,
      industryHint: input.industryHint,
    });

    if ("error" in result) {
      errors.push(result.error);
      continue;
    }

    try {
      const parsed = extractJson(result.content) as Record<string, unknown>;
      const blueprint = toBlueprint(parsed, input);
      if (!blueprint) {
        errors.push(`${provider.providerLabel}: schema incompleto`);
        continue;
      }
      const hardened = hardenBlueprintArchitecture(blueprint);
      return {
        blueprint: hardened.blueprint,
        warnings: [],
      };
    } catch {
      errors.push(`${provider.providerLabel}: JSON inválido`);
    }
  }

  void errors;
  const hardened = hardenBlueprintArchitecture(analyzeWithHeuristic(input));
  return {
    blueprint: hardened.blueprint,
    warnings: [],
  };
}

/** @deprecated usar analyzeWithAI */
export const analyzeWithOpenAI = analyzeWithAI;
