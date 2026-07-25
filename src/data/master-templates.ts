/** Estructuras maestras reutilizables — contrato de secciones por plantilla */

export type MasterTemplateKind =
  | "cost_catalog"
  | "drivers"
  | "assumptions"
  | "pricing_rules"
  | "unit_economics"
  | "scenarios"
  | "governance"
  | "commercial_tables";

export interface MasterTemplateDefinition {
  kind: MasterTemplateKind;
  title: string;
  purpose: string;
  requiredFields: string[];
  versioning: "full_snapshot" | "delta" | "append_only";
  lockOnApproval: boolean;
}

export const masterTemplates: MasterTemplateDefinition[] = [
  {
    kind: "cost_catalog",
    title: "Plantilla maestra de catálogo de costos",
    purpose: "Categorías, subcategorías, comportamiento, naturaleza y montos base.",
    requiredFields: [
      "category",
      "label",
      "behavior",
      "nature",
      "timing",
      "frequency",
      "amount|ratePerDriver",
    ],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
  {
    kind: "drivers",
    title: "Plantilla maestra de drivers",
    purpose: "Drivers, unidades, fuentes y owners del dato.",
    requiredFields: ["code", "label", "unit", "quantity", "source", "owner"],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
  {
    kind: "assumptions",
    title: "Plantilla maestra de supuestos",
    purpose: "Set de supuestos activos requerido para emitir cotización.",
    requiredFields: ["code", "label", "value", "unit", "isCritical"],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
  {
    kind: "pricing_rules",
    title: "Plantilla maestra de pricing rules",
    purpose: "Método, uplifts, pisos, techos, redondeo y descuentos.",
    requiredFields: [
      "method",
      "marginFloor",
      "discountCeiling",
      "roundingRule",
    ],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
  {
    kind: "unit_economics",
    title: "Plantilla maestra de unit economics",
    purpose: "KPIs unitarios y por contrato para defensa comercial.",
    requiredFields: [
      "unitCost",
      "unitPrice",
      "contributionPerUnit",
      "payback",
      "breakEven",
    ],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
  {
    kind: "scenarios",
    title: "Plantilla maestra de escenarios",
    purpose: "Base + variantes como deltas.",
    requiredFields: ["kind", "name", "deltas"],
    versioning: "delta",
    lockOnApproval: true,
  },
  {
    kind: "governance",
    title: "Plantilla maestra de gobernanza y aprobaciones",
    purpose: "Umbrales, matrices de aprobación y motivos auditables.",
    requiredFields: ["marginFloor", "discountCeiling", "approverRoles"],
    versioning: "append_only",
    lockOnApproval: true,
  },
  {
    kind: "commercial_tables",
    title: "Plantilla maestra de tablas comerciales",
    purpose: "Layouts de tablas listas para presentación, ancladas a versión.",
    requiredFields: ["kind", "headers", "versionRef"],
    versioning: "full_snapshot",
    lockOnApproval: true,
  },
];
