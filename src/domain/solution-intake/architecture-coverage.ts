import type { IndustryCode } from "@/domain/types";
import type { TechnicalResource } from "./types";

/**
 * Dominios de costo que un arquitecto de solución debe garantizar.
 * Si faltan, el modelo de costing queda incompleto.
 */
export interface CostDomain {
  id: string;
  label: string;
  description: string;
  /** Keywords para detectar si ya hay un recurso que cubre el dominio */
  match: RegExp;
  resourceTemplate: Omit<
    TechnicalResource,
    | "id"
    | "estimatedQuantity"
    | "unitCostEstimate"
    | "confidence"
    | "editable"
    | "currency"
  >;
  critical: boolean;
}

const COMMON_DOMAINS: CostDomain[] = [
  {
    id: "delivery_people",
    label: "Personal de entrega / implementación",
    description: "Arquitectos, ingenieros, PM, analistas de construcción y go-live.",
    match: /(implement|entrega|delivery|desarrollo|ingenier|arquitect|producto|pm\b|scrum|personal de entrega)/i,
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
      rationale: "Dominio crítico: esfuerzo de entrega.",
      sourceHint: "",
    },
  },
  {
    id: "project_management",
    label: "Gestión de proyecto / PMO",
    description: "Coordinación, seguimiento, reporting y gobierno del proyecto.",
    match: /(pmo|gestión de proyecto|gestion de proyecto|project management|coordinaci)/i,
    critical: true,
    resourceTemplate: {
      name: "Gestión de proyecto / PMO",
      category: "Personal productivo",
      resourceType: "people",
      unit: "FTE",
      behavior: "fixed",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: gobierno y seguimiento del proyecto.",
      sourceHint: "",
    },
  },
  {
    id: "platform_software",
    label: "Plataforma / software core",
    description: "Licencias, suscripción o build del producto/plataforma central.",
    match: /(plataforma|software core|saas|licen|erp|core|aplicación|aplicacion|producto)/i,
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
      rationale: "Dominio crítico: motor de la solución.",
      sourceHint: "",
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
      unit: "mes",
      behavior: "semi_variable",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: capacidad y ambientes.",
      sourceHint: "",
    },
  },
  {
    id: "integrations",
    label: "Integraciones / APIs / middleware",
    description: "Conectores, ESB, iPaaS, interfaces.",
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
      rationale: "Dominio crítico: interfaces y conectores.",
      sourceHint: "",
    },
  },
  {
    id: "security_compliance",
    label: "Seguridad y cumplimiento",
    description: "IAM, cifrado, monitoring de seguridad, auditorías.",
    match: /(segur|security|iam|soc|iso|cumplim|compliance|cifrado|firewall|waf|identity)/i,
    critical: true,
    resourceTemplate: {
      name: "Seguridad y cumplimiento",
      category: "Seguridad",
      resourceType: "operations",
      unit: "mes",
      behavior: "fixed",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: seguridad y compliance.",
      sourceHint: "",
    },
  },
  {
    id: "data_analytics",
    label: "Datos / analítica / observabilidad",
    description: "Pipelines, BI, logging, APM, monitoring.",
    match: /(dato|data|analít|analit|observab|monitor|logging|apm|bi\b|warehouse|etl)/i,
    critical: true,
    resourceTemplate: {
      name: "Datos, analítica u observabilidad",
      category: "Datos",
      resourceType: "data",
      unit: "mes",
      behavior: "semi_variable",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: datos y observabilidad de run.",
      sourceHint: "",
    },
  },
  {
    id: "support_ops",
    label: "Soporte / operaciones / CS",
    description: "Soporte L1-L3, NOC, customer success, run.",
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
      rationale: "Dominio crítico: operación recurrente.",
      sourceHint: "",
    },
  },
  {
    id: "third_party",
    label: "Servicios / software de terceros",
    description: "Vendors, SaaS auxiliares, partners.",
    match: /(tercer|vendor|partner|saas auxiliar|proveedor|marketplace)/i,
    critical: true,
    resourceTemplate: {
      name: "Servicios o software de terceros",
      category: "Terceros",
      resourceType: "third_party",
      unit: "mes",
      behavior: "fixed",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: dependencias externas.",
      sourceHint: "",
    },
  },
  {
    id: "training_change",
    label: "Capacitación y gestión del cambio",
    description: "Enablement, documentación, adopción.",
    match: /(capacita|entrenamiento|training|cambio|enablement|adopci|onboarding)/i,
    critical: true,
    resourceTemplate: {
      name: "Capacitación y gestión del cambio",
      category: "Preventa e implementación",
      resourceType: "people",
      unit: "horas",
      behavior: "fixed",
      nature: "indirect",
      timing: "one_time",
      frequency: "one_time",
      rationale: "Dominio crítico: adopción y enablement.",
      sourceHint: "",
    },
  },
  {
    id: "documentation",
    label: "Documentación técnica / funcional",
    description: "Manuales, runbooks, especificaciones.",
    match: /(documentaci|runbook|manual|especifica)/i,
    critical: true,
    resourceTemplate: {
      name: "Documentación técnica / funcional",
      category: "Preventa e implementación",
      resourceType: "people",
      unit: "horas",
      behavior: "fixed",
      nature: "indirect",
      timing: "one_time",
      frequency: "one_time",
      rationale: "Dominio crítico: documentación de entrega y operación.",
      sourceHint: "",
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
      unit: "mes",
      behavior: "fixed",
      nature: "overhead",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico: overhead atribuible.",
      sourceHint: "",
    },
  },
  {
    id: "contingency",
    label: "Contingencia / reserva de riesgo",
    description: "Buffer ante incertidumbre técnica o de alcance.",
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
      rationale: "Dominio crítico: reserva de riesgo.",
      sourceHint: "",
    },
  },
];

const TECH_EXTRA: CostDomain[] = [
  {
    id: "qa_testing",
    label: "QA / testing / UAT",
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
      rationale: "Dominio crítico tech: calidad y go-live.",
      sourceHint: "",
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
      rationale: "Dominio crítico tech: consumo comercial.",
      sourceHint: "",
    },
  },
  {
    id: "devops_cicd",
    label: "DevOps / CI-CD / release",
    description: "Pipelines, release engineering, toolchains.",
    match: /(devops|ci\/?cd|pipeline|release|deploy)/i,
    critical: true,
    resourceTemplate: {
      name: "DevOps / CI-CD / release",
      category: "Infraestructura",
      resourceType: "operations",
      unit: "mes",
      behavior: "fixed",
      nature: "indirect",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico tech: entrega continua y releases.",
      sourceHint: "",
    },
  },
  {
    id: "maintenance_bugfix",
    label: "Mantenimiento / bugfix",
    description: "Soporte correctivo post go-live.",
    match: /(mantenim|bugfix|warranty|garantía|garantia|correctiv)/i,
    critical: true,
    resourceTemplate: {
      name: "Mantenimiento / bugfix",
      category: "Operaciones",
      resourceType: "people",
      unit: "horas",
      behavior: "fixed",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico tech: costo post go-live.",
      sourceHint: "",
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
      unit: "vehículo",
      behavior: "fixed",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico logística: capacidad de red.",
      sourceHint: "",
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
      rationale: "Dominio crítico logística: variable por distancia.",
      sourceHint: "",
    },
  },
  {
    id: "warehousing",
    label: "Almacenamiento / fulfillment",
    description: "Hub, m2, picking, packing.",
    match: /(almacen|fulfillment|hub|bodega|warehouse|picking)/i,
    critical: true,
    resourceTemplate: {
      name: "Almacenamiento / fulfillment",
      category: "Almacenamiento y fulfillment",
      resourceType: "infrastructure",
      unit: "m2",
      behavior: "semi_variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico logística: hubs e inventario.",
      sourceHint: "",
    },
  },
  {
    id: "last_mile_labor",
    label: "Mano de obra operativa / última milla",
    description: "Conductores, helpers, operadores de hub.",
    match: /(mano de obra|última milla|ultima milla|conductor|driver operativo|courier)/i,
    critical: true,
    resourceTemplate: {
      name: "Mano de obra operativa / última milla",
      category: "Mano de obra operativa",
      resourceType: "people",
      unit: "entrega",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "deliveries",
      rationale: "Dominio crítico logística: labor operativa.",
      sourceHint: "",
    },
  },
  {
    id: "routing_software",
    label: "Software de ruteo / TMS",
    description: "Optimización de rutas, TMS, tracking.",
    match: /(ruteo|routing|tms|tracking|despacho)/i,
    critical: true,
    resourceTemplate: {
      name: "Software de ruteo / TMS",
      category: "Software",
      resourceType: "software",
      unit: "licencia",
      behavior: "fixed",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico logística: sistemas de despacho.",
      sourceHint: "",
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
      unit: "lead",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "leads",
      rationale: "Dominio crítico seguros: OPEX de adquisición.",
      sourceHint: "",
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
      unit: "póliza",
      behavior: "variable",
      nature: "third_party",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "policies_bound",
      rationale: "Dominio crítico: TECH_RISK separado de OPEX.",
      sourceHint: "",
    },
  },
  {
    id: "claims_opex",
    label: "Claims handling (OPEX)",
    description: "Operación de siniestros, no severidad técnica.",
    match: /(claims|siniestro|reclamo|adjuster)/i,
    critical: true,
    resourceTemplate: {
      name: "Claims handling (OPEX)",
      category: "Claims handling",
      resourceType: "operations",
      unit: "reclamo",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "claims",
      rationale: "Dominio crítico: OPEX de claims.",
      sourceHint: "",
    },
  },
  {
    id: "underwriting_ops",
    label: "Underwriting / suscripción (OPEX)",
    description: "Operación de suscripción y reglas.",
    match: /(underwrit|suscrip|underwriting)/i,
    critical: true,
    resourceTemplate: {
      name: "Underwriting / suscripción (OPEX)",
      category: "Operaciones",
      resourceType: "operations",
      unit: "póliza",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      driverCode: "policies_bound",
      rationale: "Dominio crítico seguros: suscripción operativa.",
      sourceHint: "",
    },
  },
  {
    id: "policy_admin",
    label: "Administración de pólizas",
    description: "Policy admin, endosos, billing operativo.",
    match: /(policy admin|administración de póliza|administracion de poliza|endoso|billing)/i,
    critical: true,
    resourceTemplate: {
      name: "Administración de pólizas",
      category: "Operaciones",
      resourceType: "operations",
      unit: "póliza",
      behavior: "variable",
      nature: "direct",
      timing: "recurring",
      frequency: "monthly",
      rationale: "Dominio crítico seguros: administración de cartera.",
      sourceHint: "",
    },
  },
];

export function domainsFor(industry: IndustryCode | "" | "auto"): CostDomain[] {
  if (industry === "logistics") return [...COMMON_DOMAINS, ...LOGISTICS_EXTRA];
  if (industry === "auto_insurance_us")
    return [...COMMON_DOMAINS, ...INSURANCE_EXTRA];
  return [...COMMON_DOMAINS, ...TECH_EXTRA];
}

/** Texto de checklist obligatorio para prompts de IA. */
export function architectureChecklistForPrompt(
  industry: IndustryCode | "" | "auto",
): string {
  const domains = domainsFor(industry === "auto" || !industry ? "technology" : industry);
  const lines = domains
    .filter((d) => d.critical)
    .map((d, i) => `${i + 1}. ${d.label} → categoría sugerida: ${d.resourceTemplate.category}`);
  return lines.join("\n");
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
  return [r.name, r.category, r.subcategory, r.resourceType, r.rationale, r.sourceHint]
    .filter(Boolean)
    .join(" ");
}

export function assessArchitectureCoverage(
  resources: TechnicalResource[],
  industry: IndustryCode | "" | "auto",
): CoverageReport {
  const domains = domainsFor(industry === "auto" ? "technology" : industry);
  const items: CoverageItem[] = domains.map((domain) => {
    const matchedResourceIds = resources
      .filter((r) => domain.match.test(resourceHaystack(r)))
      .map((r) => r.id);
    return {
      domainId: domain.id,
      label: domain.label,
      description: domain.description,
      critical: domain.critical,
      covered: matchedResourceIds.length > 0,
      matchedResourceIds,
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
        ? `${missingCritical.length} dominio(s) crítico(s) sin cubrir.`
        : "",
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
      currency: "USD",
      estimatedQuantity: 0,
      unitCostEstimate: 0,
      confidence: "low",
      editable: true,
    });
  }

  const report = assessArchitectureCoverage(next, industry);
  return { resources: next, addedDomainIds, report };
}
