import { SolutionBlueprintSchema, type SolutionBlueprint } from "./types";
import type { IndustryCode } from "@/domain/types";
import { analyzeWithHeuristic } from "./heuristic";
import { ensureArchitectureCompleteness } from "./architecture-coverage";

const SYSTEM_PROMPT = `Eres un Principal Solution Architect + Lead Cost Engineer de consultoría.
Tu trabajo es descomponer una solución en TODOS los componentes de costo que un arquitecto senior exigiría antes de cotizar.
Si omites un dominio crítico, el negocio pierde margen o asume riesgo oculto.

ROL:
- Piensa en arquitectura end-to-end: build, integrate, secure, run, support, data, vendors, overhead, contingencia.
- Sé exhaustivo en la ESTRUCTURA de costos. Prefiere una línea de más (editable) que un hueco silencioso.
- Diferencia one-time vs recurring, directo vs indirecto, tercero vs propio.

CHECKLIST OBLIGATORIO (debe quedar cubierto con al menos una línea cada uno, salvo que justifiques exclusión en openQuestions):
1) Personal de entrega/implementación
2) Plataforma / software core
3) Infraestructura cloud/hosting (prod y no-prod si aplica)
4) Integraciones / APIs
5) Seguridad y cumplimiento
6) Datos / analítica / observabilidad (si aplica al alcance)
7) Soporte / operaciones / customer success
8) Terceros / vendors
9) Capacitación / change management (si hay usuarios finales)
10) Overhead asignado
11) Contingencia / reserva de riesgo
+ específicos por industria:
  - Technology: QA/testing, licencias/seats/consumo
  - Logistics: flota, combustible/energía, fulfillment si aplica
  - Auto insurance US: adquisición OPEX, claims OPEX, TECH_RISK separado (nunca mezclar loss cost con OPEX). Sin regulación estatal inventada.

REGLA CRÍTICA — NO INVENTES DATOS NUMÉRICOS:
- estimatedQuantity = 0 siempre
- unitCostEstimate = 0 siempre
- drivers.quantity = 0 siempre
- assumptions.value = "" salvo número explícito en el texto del usuario
- No inventes precios, FTE, horas, márgenes ni volúmenes

En rationale explica POR QUÉ el componente es necesario arquitectónicamente.
En openQuestions lista lo que el usuario debe confirmar para no subestimar costo.
En risks lista riesgos de subestimación (cualitativos, sin cifras inventadas).

Industria: technology | logistics | auto_insurance_us
Responde SOLO JSON válido. Sin markdown.`;

function buildUserPrompt(text: string, industryHint?: IndustryCode | "auto") {
  return `Industria sugerida: ${industryHint ?? "auto"}

Actúa como arquitecto técnico senior. Identifica TODOS los componentes de costo de la solución.
No inventes montos. Si un dominio crítico no aparece en el texto, igual inclúyelo como línea estructural con cantidad/costo 0 y justifícalo.

Contenido a analizar:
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
    "quantity": 0, "source": "Captura del usuario", "owner": ""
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
      rationale: `${String(r.rationale ?? "Estructura propuesta")}. Completa cantidad y costo unitario con datos reales del proyecto.`,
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
            source: "Captura del usuario",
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
            source: "Captura del usuario",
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
  const { resources, addedDomainIds, report } = ensureArchitectureCompleteness(
    blueprint.resources,
    blueprint.industry,
  );

  const warnings: string[] = [];
  if (addedDomainIds.length) {
    warnings.push(
      `Arquitectura: se agregaron ${addedDomainIds.length} dominio(s) crítico(s) faltantes para no subestimar el costo total.`,
    );
  }
  if (report.missingOptional.length) {
    warnings.push(
      `Revisa dominios opcionales no cubiertos: ${report.missingOptional.map((m) => m.label).join(", ")}.`,
    );
  }
  warnings.push(report.businessImpactNote);

  const openQuestions = [
    ...blueprint.openQuestions,
    ...report.missingCritical.map(
      (m) => `Completar y costear dominio crítico: ${m.label}`,
    ),
  ];

  const risks = [
    ...blueprint.risks,
    ...(addedDomainIds.length
      ? [
          "Componentes críticos fueron añadidos por el motor de cobertura arquitectónica; valida cada uno antes de cotizar.",
        ]
      : []),
  ];

  return {
    blueprint: {
      ...blueprint,
      resources,
      openQuestions: [...new Set(openQuestions)],
      risks: [...new Set(risks)],
      updatedAt: new Date().toISOString(),
    },
    warnings,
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
      warnings: [
        "No hay API de IA configurada (MISTRAL_API_KEY). Se usó análisis heurístico + cobertura arquitectónica.",
        ...hardened.warnings,
      ],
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
        warnings: [
          ...(errors.length
            ? [`Usado ${provider.providerLabel} tras fallos previos.`]
            : []),
          ...hardened.warnings,
        ],
      };
    } catch {
      errors.push(`${provider.providerLabel}: JSON inválido`);
    }
  }

  const hardened = hardenBlueprintArchitecture(analyzeWithHeuristic(input));
  return {
    blueprint: hardened.blueprint,
    warnings: [
      "IA no produjo un blueprint válido. Fallback heurístico + cobertura arquitectónica.",
      ...errors,
      ...hardened.warnings,
    ],
  };
}

/** @deprecated usar analyzeWithAI */
export const analyzeWithOpenAI = analyzeWithAI;
