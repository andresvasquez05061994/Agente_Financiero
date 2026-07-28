import * as XLSX from "xlsx";
import type { SolutionBlueprint, TechnicalResource } from "./types";

const RESOURCE_HEADERS = [
  "id",
  "name",
  "category",
  "subcategory",
  "resourceType",
  "unit",
  "currency",
  "estimatedQuantity",
  "unitCostEstimate",
  "lineTotal",
  "behavior",
  "nature",
  "timing",
  "frequency",
  "driverCode",
  "confidence",
  "rationale",
  "sourceHint",
] as const;

function lineTotal(r: TechnicalResource): number {
  return Number(r.estimatedQuantity || 0) * Number(r.unitCostEstimate || 0);
}

export function blueprintToWorkbook(blueprint: SolutionBlueprint): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const meta = [
    ["id", blueprint.id],
    ["title", blueprint.title],
    ["industry", blueprint.industry],
    ["useCase", blueprint.useCase],
    ["segment", blueprint.segment ?? ""],
    ["summary", blueprint.summary],
    ["sourceType", blueprint.sourceType],
    ["sourceUrl", blueprint.sourceUrl ?? ""],
    ["analysisMode", blueprint.analysisMode],
    ["updatedAt", blueprint.updatedAt],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(meta),
    "Meta",
  );

  const resourceRows = [
    [...RESOURCE_HEADERS],
    ...blueprint.resources.map((r) =>
      RESOURCE_HEADERS.map((h) => {
        if (h === "lineTotal") return lineTotal(r);
        const v = r[h as keyof TechnicalResource];
        return v == null ? "" : v;
      }),
    ),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(resourceRows),
    "Resources",
  );

  const driverRows = [
    ["id", "code", "label", "unit", "quantity", "source", "owner"],
    ...blueprint.drivers.map((d) => [
      d.id,
      d.code,
      d.label,
      d.unit,
      d.quantity,
      d.source ?? "",
      d.owner ?? "",
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(driverRows),
    "Drivers",
  );

  const assumptionRows = [
    ["id", "code", "label", "value", "unit", "isCritical", "source"],
    ...blueprint.assumptions.map((a) => [
      a.id,
      a.code,
      a.label,
      a.value,
      a.unit ?? "",
      a.isCritical ? "TRUE" : "FALSE",
      a.source ?? "",
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(assumptionRows),
    "Assumptions",
  );

  const caps = [
    ["technicalCapabilities"],
    ...blueprint.technicalCapabilities.map((c) => [c]),
    [],
    ["risks"],
    ...blueprint.risks.map((r) => [r]),
    [],
    ["openQuestions"],
    ...blueprint.openQuestions.map((q) => [q]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(caps), "Notes");

  return wb;
}

export function exportBlueprintToExcelBuffer(
  blueprint: SolutionBlueprint,
): ArrayBuffer {
  const wb = blueprintToWorkbook(blueprint);
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

export function exportBlueprintToExcelFilename(blueprint: SolutionBlueprint) {
  const safe = blueprint.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `meridian-template-${safe || blueprint.id}.xlsx`;
}

function sheetToObjects(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
}

function metaFromSheet(sheet?: XLSX.WorkSheet): Record<string, string> {
  if (!sheet) return {};
  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    defval: "",
  });
  const out: Record<string, string> = {};
  for (const row of rows) {
    if (!row?.[0]) continue;
    out[String(row[0])] = String(row[1] ?? "");
  }
  return out;
}

/** Importa un Excel Meridian (hojas Meta/Resources/Drivers/Assumptions). */
export function importBlueprintFromExcel(
  data: ArrayBuffer,
  fallback?: SolutionBlueprint,
): SolutionBlueprint {
  const wb = XLSX.read(data, { type: "array" });
  const meta = metaFromSheet(wb.Sheets.Meta);
  const now = new Date().toISOString();

  const resourcesSheet = wb.Sheets.Resources;
  const driversSheet = wb.Sheets.Drivers;
  const assumptionsSheet = wb.Sheets.Assumptions;

  const resourceObjs = resourcesSheet ? sheetToObjects(resourcesSheet) : [];
  const driverObjs = driversSheet ? sheetToObjects(driversSheet) : [];
  const assumptionObjs = assumptionsSheet
    ? sheetToObjects(assumptionsSheet)
    : [];

  const resources: TechnicalResource[] = resourceObjs.map((row, idx) => ({
    id: String(row.id || `res-imp-${idx + 1}`),
    name: String(row.name || `Recurso ${idx + 1}`),
    category: String(row.category || "General"),
    subcategory: row.subcategory ? String(row.subcategory) : undefined,
    resourceType: (String(row.resourceType || "other") as TechnicalResource["resourceType"]),
    unit: String(row.unit || "USD"),
    currency: row.currency === "COP" ? "COP" : "USD",
    estimatedQuantity: Number(row.estimatedQuantity || 0),
    unitCostEstimate: Number(row.unitCostEstimate || 0),
    behavior: (String(row.behavior || "fixed") as TechnicalResource["behavior"]),
    nature: (String(row.nature || "direct") as TechnicalResource["nature"]),
    timing: (String(row.timing || "recurring") as TechnicalResource["timing"]),
    frequency: (String(row.frequency || "monthly") as TechnicalResource["frequency"]),
    driverCode: row.driverCode ? String(row.driverCode) : undefined,
    confidence: (String(row.confidence || "medium") as TechnicalResource["confidence"]),
    rationale: String(row.rationale || "Importado desde Excel"),
    sourceHint: row.sourceHint ? String(row.sourceHint) : undefined,
    editable: true,
  }));

  const drivers = driverObjs.map((row, idx) => ({
    id: String(row.id || `d-imp-${idx + 1}`),
    code: String(row.code || `driver_${idx + 1}`),
    label: String(row.label || row.code || `Driver ${idx + 1}`),
    unit: String(row.unit || "units"),
    quantity: Number(row.quantity || 0),
    source: row.source ? String(row.source) : undefined,
    owner: row.owner ? String(row.owner) : undefined,
  }));

  const assumptions = assumptionObjs.map((row, idx) => {
    const raw = row.value;
    let value: string | number | boolean = String(raw ?? "");
    if (raw === true || raw === false) value = Boolean(raw);
    else if (raw !== "" && !Number.isNaN(Number(raw))) value = Number(raw);
    return {
      id: String(row.id || `a-imp-${idx + 1}`),
      code: String(row.code || `assumption_${idx + 1}`),
      label: String(row.label || row.code || `Supuesto ${idx + 1}`),
      value,
      unit: row.unit ? String(row.unit) : undefined,
      isCritical:
        String(row.isCritical).toUpperCase() === "TRUE" ||
        row.isCritical === true,
      source: row.source ? String(row.source) : undefined,
    };
  });

  const industry = (meta.industry ||
    fallback?.industry ||
    "technology") as SolutionBlueprint["industry"];

  return {
    id: meta.id || fallback?.id || `sol-imp-${Date.now()}`,
    title: meta.title || fallback?.title || "Plantilla importada",
    summary: meta.summary || fallback?.summary || "",
    industry,
    useCase: meta.useCase || fallback?.useCase || meta.title || "Importada",
    segment: meta.segment || fallback?.segment,
    sourceType: (meta.sourceType as "prompt" | "url") || fallback?.sourceType || "prompt",
    sourceText: fallback?.sourceText || "Importado desde Excel",
    sourceUrl: meta.sourceUrl || fallback?.sourceUrl,
    analysisMode: fallback?.analysisMode || "heuristic",
    technicalCapabilities: fallback?.technicalCapabilities ?? [],
    resources,
    drivers,
    assumptions,
    risks: fallback?.risks ?? [],
    openQuestions: fallback?.openQuestions ?? [],
    createdAt: fallback?.createdAt || now,
    updatedAt: now,
  };
}

export function downloadExcel(blueprint: SolutionBlueprint) {
  const buffer = exportBlueprintToExcelBuffer(blueprint);
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = exportBlueprintToExcelFilename(blueprint);
  a.click();
  URL.revokeObjectURL(url);
}
