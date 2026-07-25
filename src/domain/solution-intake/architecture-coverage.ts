import type { IndustryCode } from "@/domain/types";
import type { TechnicalResource } from "./types";

/**
 * Dominios de costo que un arquitecto de solución debe garantizar.
 * Si faltan, el modelo de costing queda incompleto y el negocio queda expuesto.
 */
export interface CostDomain {
  id: string;
  label: string;
  description: string;
  /** Keywords para detectar si ya hay un recurso que cubre el dominio */
  match: RegExp;
  resourceTemplate: Omit<
    TechnicalResource,
    "id" | "estimatedQuantity" | "unitCostEstimate" | "confidence" | "editable"
  >;
  critical: boolean;
}

const COMMON_DOMAINS: CostDomain[] = [
  {
    id: "delivery_people",
    label: "Personal de entrega / implementación",
    description: "Arquitectos, ingenieros, PM, analistas necesarios para construir y poner en marcha.",
    match: /(implement|entrega|delivery|desarrollo|ingenier|arquitect|producto|pm\b|scrum)/i,
    critical: true,
    resourceTemplate: {
      name: "Personal de entrega / implementación",
      category: "Personal productivo",
      resourceType: "people",
      unit: "FTE",
      behavior: "fixed",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: undefined,
      rationale:
        "Dominio crítico de arquitectura: sin costo de personal de entrega el modelo subestima el esfuerzo real.",
      sourceHint: "Completar con roles y carga real del proyecto",
    },
  },
  {
    id: "platform_software",
    label: "Plataforma / software core",
    description: "Licencias, suscripción o build del producto/plataforma central.",
    match: /(plataforma|software|saas|licen|erp|core|aplicación|aplicacion|producto)/i,
    critical: true,
    resourceTemplate: {
      name: "Plataforma / software core",
      category: "Software",
      resourceType: "software",
      unit: "licencia",
      behavior: "fixed",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio crítico: el motor de la solución debe tener línea de costo explícita.",
      sourceHint: "Licenciamiento, build interno o suscripción",
    },
  },
  {
    id: "infrastructure",
    label: "Infraestructura / cloud / hosting",
    description: "Compute, storage, red, ambientes (dev/qa/prod).",
    match: /(infra|cloud|hosting|aws|azure|gcp|servidor|storage|almacen|ambiente|kubernetes|vm\b)/i,
    critical: true,
    resourceTemplate: {
      name: "Infraestructura cloud / hosting",
      category: "Infraestructura",
      resourceType: "infrastructure",
      unit: "USD/month",
      behavior: "semi_variable",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio crítico: ambientes y capacidad de cómputo suelen omitirse y erosionan margen.",
      sourceHint: "Incluir prod + no-prod si aplica",
    },
  },
  {
    id: "integrations",
    label: "Integraciones / APIs / middleware",
    description: "Conectores, ESB, iPaaS, desarrollo de interfaces.",
    match: /(integr|api|middleware|conector|etl|ipaas|esb|webhook)/i,
    critical: true,
    resourceTemplate: {
      name: "Integraciones / APIs",
      category: "Integraciones",
      resourceType: "software",
      unit: "integración",
      behavior: "stepped",
      nature: "direct",
      timing: "one_time",
      frequency: "one_time",
      driverCode: "integrations",
      rationale:
        "Dominio crítico: cada integración agrega costo one-time y recurrente de mantenimiento.",
      sourceHint: "Listar sistemas a conectar",
    },
  },
  {
    id: "security_compliance",
    label: "Seguridad y cumplimiento",
    description: "IAM, cifrado, monitoring de seguridad, auditorías, compliance.",
    match: /(segur|security|iam|soc|iso|cumplim|compliance|cifrado|firewall|waf|identity)/i,
    critical: true,
    resourceTemplate: {
      name: "Seguridad y cumplimiento",
      category: "Seguridad",
      resourceType: "operations",
      unit: "USD/month",
      behavior: "fixed",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio crítico de arquitectura: seguridad omitida genera riesgo legal y sobrecostos correctivos.",
      sourceHint: "Herramientas, auditorías, hardening",
    },
  },
  {
    id: "data_analytics",
    label: "Datos / analítica / observabilidad",
    description: "Pipelines, BI, logging, APM, monitoring.",
    match: /(dato|data|analít|analit|observab|monitor|logging|apm|bi\b|warehouse|etl)/i,
    critical: false,
    resourceTemplate: {
      name: "Datos, analítica u observabilidad",
      category: "Datos",
      resourceType: "data",
      unit: "USD/month",
      behavior: "semi_variable",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio de arquitectura: sin observabilidad y datos el run-cost queda incompleto.",
      sourceHint: "Confirmar si aplica al alcance",
    },
  },
  {
    id: "support_ops",
    label: "Soporte / operaciones / CS",
    description: "Soporte L1-L3, NOC, customer success, run operations.",
    match: /(soporte|support|operacion|operación|customer success|cs\b|noc|helpdesk|mesa de ayuda)/i,
    critical: true,
    resourceTemplate: {
      name: "Soporte y operaciones (run)",
      category: "Operaciones",
      resourceType: "operations",
      unit: "horas",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio crítico: el costo de operar la solución define la rentabilidad recurrente.",
      sourceHint: "SLA, turnos, canales de soporte",
    },
  },
  {
    id: "third_party",
    label: "Servicios / software de terceros",
    description: "Vendors, SaaS auxiliares, partners, marketplaces de datos.",
    match: /(tercer|vendor|partner|saas auxiliar|proveedor|marketplace)/i,
    critical: false,
    resourceTemplate: {
      name: "Servicios o software de terceros",
      category: "Terceros",
      resourceType: "third_party",
      unit: "USD/month",
      behavior: "fixed",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio de arquitectura: dependencias externas con costo recurrente o por uso.",
      sourceHint: "Listar vendors contractuales",
    },
  },
  {
    id: "training_change",
    label: "Capacitación y gestión del cambio",
    description: "Enablement, documentación, adopción de usuarios.",
    match: /(capacita|entrenamiento|training|cambio|enablement|adopci|onboarding)/i,
    critical: false,
    resourceTemplate: {
      name: "Capacitación y gestión del cambio",
      category: "Preventa e implementación",
      resourceType: "people",
      unit: "horas",
      behavior: "fixed",
      nature: "indirect",
      timing: "one_time",
      frequency: "one_time",
      rationale:
        "Dominio frecuente omitido: sin adopción el valor (y el renew) se deteriora.",
      sourceHint: "Horas de training y materiales",
    },
  },
  {
    id: "overhead",
    label: "Overhead asignado",
    description: "Costo indirecto corporativo atribuible al proyecto.",
    match: /(overhead|gastos generales|indirecto corporativo|burden)/i,
    critical: true,
    resourceTemplate: {
      name: "Overhead asignado",
      category: "Overhead",
      resourceType: "overhead",
      unit: "USD/month",
      behavior: "fixed",
      nature: "overhead",
      timing: "recurring",
      frequency: "monthly",
      rationale:
        "Dominio crítico financiero: sin overhead el margen aparente engaña al negocio.",
      sourceHint: "Política de asignación de la firma/cliente",
    },
  },
  {
    id: "contingency",
    label: "Contingencia / reserva de riesgo",
    description: "Buffer explícito ante incertidumbre técnica o de alcance.",
    match: /(contingen|reserva|buffer|risk reserve)/i,
    critical: true,
    resourceTemplate: {
      name: "Contingencia técnica / de alcance",
      category: "Contingencia",
      resourceType: "other",
      unit: "USD",
      behavior: "fixed",
      nature: "contingency",
      timing: "one_time",
      frequency: "one_time",
      rationale:
        "Dominio crítico de gobernanza: protege margen ante incertidumbre no precificada.",
      sourceHint: "Definir % o monto según política",
    },
  },
];

const TECH_EXTRA: CostDomain[] = [
  {
    id: "qa_testing",
    label: "QA / testing / ambientes",
    description: "Pruebas funcionales, performance, UAT, tooling de QA.",
    match: /(qa\b|testing|prueba|uat|quality|calidad)/i,
    critical: true,
    resourceTemplate: {
      name: "QA, testing y validación",
      category: "QA y soporte técnico",
      resourceType: "people",
      unit: "horas",
      behavior: "variable",
      nature: "direct",
      timing: "one_time",
      frequency: "one_time",
      rationale: "En tecnología, omitir QA distorsiona costo de go-live y rework.",
      sourceHint: "Ciclos de prueba y automatización",
    },
  },
  {
    id: "licenses_seats",
    label: "Licencias / seats / consumo",
    description: "Usuarios, tenants, API calls, unidades de consumo.",
    match: /(seat|usuario|licen|consumo|tenant|api call)/i,
    critical: true,
    resourceTemplate: {
      name: "Licencias / seats / consumo",
      category: "Software",
      resourceType: "software",
      unit: "usuario",
      behavior: "variable",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "active_users",
      rationale: "Driver comercial típico en SaaS; debe modelarse aparte del build.",
      sourceHint: "Capturar seats o unidades de consumo reales",
    },
  },
];

const LOGISTICS_EXTRA: CostDomain[] = [
  {
    id: "fleet_transport",
    label: "Flota / transporte",
    description: "Vehículos, leasing, capacidad de red.",
    match: /(flota|fleet|vehícul|vehiculo|transporte|ruta)/i,
    critical: true,
    resourceTemplate: {
      name: "Flota / transporte",
      category: "Flota",
      resourceType: "operations",
      unit: "vehicles",
      behavior: "fixed",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Sin flota el costo de red queda incompleto.",
      sourceHint: "Unidades propias o tercerizadas",
    },
  },
  {
    id: "fuel_energy",
    label: "Combustible / energía",
    description: "Costo variable por km/ruta.",
    match: /(combustible|fuel|energ|diesel|eléctrico|electrico)/i,
    critical: true,
    resourceTemplate: {
      name: "Combustible / energía",
      category: "Combustible o energía",
      resourceType: "operations",
      unit: "km",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "km",
      rationale: "Driver variable dominante en última milla.",
      sourceHint: "Tarifa real por km o kWh",
    },
  },
  {
    id: "warehousing",
    label: "Almacenamiento / fulfillment",
    description: "Hub, m2, picking, packing.",
    match: /(almacen|fulfillment|hub|bodega|warehouse|picking)/i,
    critical: false,
    resourceTemplate: {
      name: "Almacenamiento / fulfillment",
      category: "Almacenamiento y fulfillment",
      resourceType: "infrastructure",
      unit: "m2",
      behavior: "semi_variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Si hay inventario o cross-dock, debe tener línea propia.",
      sourceHint: "Confirmar si aplica al alcance",
    },
  },
];

const INSURANCE_EXTRA: CostDomain[] = [
  {
    id: "acquisition_opex",
    label: "Adquisición (OPEX)",
    description: "Marketing, leads, CAC operativo — no es loss cost.",
    match: /(adquisic|cac|lead|marketing|media)/i,
    critical: true,
    resourceTemplate: {
      name: "Adquisición (OPEX)",
      category: "Adquisición",
      resourceType: "operations",
      unit: "leads",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "leads",
      rationale: "OPEX de adquisición; no mezclar con costo técnico del riesgo.",
      sourceHint: "Costo real por lead/quote",
    },
  },
  {
    id: "tech_risk",
    label: "Costo técnico del riesgo",
    description: "Loss cost / reaseguro / protección — separado del OPEX.",
    match: /(risk_technical|loss cost|reaseguro|siniestro técnico|protección de riesgo|loss ratio)/i,
    critical: true,
    resourceTemplate: {
      name: "Costo técnico del riesgo (configurable)",
      category: "Reaseguro / protección de riesgo",
      resourceType: "risk_technical",
      unit: "policies",
      behavior: "variable",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "policies_bound",
      rationale:
        "Obligatorio separar TECH_RISK de OPEX. Variable configurable; sin regulación inventada.",
      sourceHint: "Proxy actuarial o reaseguro — captura del usuario",
    },
  },
  {
    id: "claims_opex",
    label: "Claims handling (OPEX)",
    description: "Operación de siniestros, no la severidad técnica.",
    match: /(claims|siniestro|reclamo|adjuster)/i,
    critical: true,
    resourceTemplate: {
      name: "Claims handling (OPEX)",
      category: "Claims handling",
      resourceType: "operations",
      unit: "claims",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "claims",
      rationale: "OPEX de claims distinto del loss cost técnico.",
      sourceHint: "Costo por reclamo operativo",
    },
  },
];

function domainsFor(industry: IndustryCode | "" | "auto"): CostDomain[] {
  if (industry === "logistics") return [...COMMON_DOMAINS, ...LOGISTICS_EXTRA];
  if (industry === "auto_insurance_us")
    return [...COMMON_DOMAINS, ...INSURANCE_EXTRA];
  return [...COMMON_DOMAINS, ...TECH_EXTRA];
}

export interface CoverageItem {
  domainId: string;
  label: string;
  description: string;
  critical: boolean;
  covered: boolean;
  matchedResourceIds: string[];
}

export interface CoverageReport {
  industry: IndustryCode | "";
  items: CoverageItem[];
  missingCritical: CoverageItem[];
  missingOptional: CoverageItem[];
  scorePct: number;
  businessImpactNote: string;
}

function resourceHaystack(r: TechnicalResource): string {
  return [
    r.name,
    r.category,
    r.subcategory ?? "",
    r.resourceType,
    r.rationale,
    r.driverCode ?? "",
  ].join(" ");
}

export function assessArchitectureCoverage(
  resources: TechnicalResource[],
  industry: IndustryCode | "" | "auto",
): CoverageReport {
  const domains = domainsFor(industry === "auto" ? "technology" : industry);
  const items: CoverageItem[] = domains.map((domain) => {
    const matched = resources.filter((r) => domain.match.test(resourceHaystack(r)));
    return {
      domainId: domain.id,
      label: domain.label,
      description: domain.description,
      critical: domain.critical,
      covered: matched.length > 0,
      matchedResourceIds: matched.map((m) => m.id),
    };
  });

  const missingCritical = items.filter((i) => i.critical && !i.covered);
  const missingOptional = items.filter((i) => !i.critical && !i.covered);
  const coveredCount = items.filter((i) => i.covered).length;
  const scorePct = items.length
    ? Math.round((coveredCount / items.length) * 100)
    : 0;

  return {
    industry: industry === "auto" ? "" : industry,
    items,
    missingCritical,
    missingOptional,
    scorePct,
    businessImpactNote:
      missingCritical.length > 0
        ? `Hay ${missingCritical.length} dominio(s) crítico(s) sin línea de costo. Cotizar así expone margen y compromiso comercial.`
        : "Cobertura crítica completa a nivel de estructura. Valida montos reales antes de cotizar.",
  };
}

/** Completa recursos faltantes de dominios críticos (montos en 0). */
export function ensureArchitectureCompleteness(
  resources: TechnicalResource[],
  industry: IndustryCode | "" | "auto",
): { resources: TechnicalResource[]; addedDomainIds: string[]; report: CoverageReport } {
  const domains = domainsFor(industry === "auto" ? "technology" : industry);
  const next = [...resources];
  const addedDomainIds: string[] = [];

  for (const domain of domains) {
    const covered = next.some((r) => domain.match.test(resourceHaystack(r)));
    if (covered) continue;
    if (!domain.critical) continue;

    addedDomainIds.push(domain.id);
    next.push({
      id: `arch-${domain.id}-${Date.now()}-${addedDomainIds.length}`,
      ...domain.resourceTemplate,
      behavior: domain.resourceTemplate.behavior,
      estimatedQuantity: 0,
      unitCostEstimate: 0,
      confidence: "low",
      editable: true,
    });
  }

  const report = assessArchitectureCoverage(next, industry);
  return { resources: next, addedDomainIds, report };
}
