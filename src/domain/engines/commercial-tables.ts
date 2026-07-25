import type { CostResult, PricingResult } from "../types";
import type { ScenarioBundle } from "./scenarios";

export type CommercialTableKind =
  | "investment_summary"
  | "internal_cost_structure"
  | "pricing_waterfall"
  | "package_compare"
  | "scenario_compare"
  | "key_assumptions"
  | "executive_profitability";

export interface CommercialTableRow {
  cells: string[];
}

export interface CommercialTableModel {
  kind: CommercialTableKind;
  title: string;
  versionRef: string;
  headers: string[];
  rows: CommercialTableRow[];
  footnotes?: string[];
}

function money(n: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

export function buildInvestmentSummary(
  versionRef: string,
  cost: CostResult,
  pricing: PricingResult,
  clientLabel: string,
): CommercialTableModel {
  return {
    kind: "investment_summary",
    title: `Resumen de inversión — ${clientLabel}`,
    versionRef,
    headers: ["Concepto", "Valor"],
    rows: [
      { cells: ["Inversión one-time", money(cost.oneTimeCost)] },
      { cells: ["Recurrente mensual", money(cost.recurringMonthlyCost)] },
      { cells: ["Costo contrato", money(cost.contractCost)] },
      { cells: ["Precio lista", money(pricing.listPrice)] },
      { cells: ["Precio neto", money(pricing.netPrice)] },
      { cells: ["Descuento efectivo", pct(pricing.effectiveDiscountPct)] },
      { cells: ["Margen bruto", pct(pricing.grossMarginPct)] },
    ],
    footnotes: [`Referencia de versión: ${versionRef}`],
  };
}

export function buildCostStructure(
  versionRef: string,
  cost: CostResult,
): CommercialTableModel {
  return {
    kind: "internal_cost_structure",
    title: "Estructura de costos interna",
    versionRef,
    headers: ["Línea", "Categoría", "Naturaleza", "Monto", "%"],
    rows: cost.composition.map((c) => ({
      cells: [
        c.label,
        c.category,
        c.nature,
        money(c.amount),
        `${c.sharePct.toFixed(1)}%`,
      ],
    })),
    footnotes: [`Total: ${money(cost.totalCost)} · Versión ${versionRef}`],
  };
}

export function buildPricingWaterfallTable(
  versionRef: string,
  pricing: PricingResult,
): CommercialTableModel {
  return {
    kind: "pricing_waterfall",
    title: "Pricing waterfall",
    versionRef,
    headers: ["Etapa", "Monto", "Delta"],
    rows: pricing.waterfall.map((w) => ({
      cells: [
        w.label,
        money(w.amount),
        w.delta === 0 ? "—" : money(w.delta),
      ],
    })),
  };
}

export function buildScenarioCompareTable(
  versionRef: string,
  bundles: ScenarioBundle[],
): CommercialTableModel {
  return {
    kind: "scenario_compare",
    title: "Comparativo de escenarios",
    versionRef,
    headers: [
      "Escenario",
      "Costo total",
      "Precio neto",
      "Margen bruto",
      "Break-even",
      "vs Base",
    ],
    rows: bundles.map((b) => ({
      cells: [
        b.scenario.name,
        money(b.cost.totalCost),
        money(b.pricing.netPrice),
        pct(b.pricing.grossMarginPct),
        b.pricing.breakEvenVolume != null
          ? String(b.pricing.breakEvenVolume)
          : "—",
        b.kpis.vsBaseScenarioPct != null
          ? pct(b.kpis.vsBaseScenarioPct)
          : "—",
      ],
    })),
  };
}

export function buildExecutiveProfitability(
  versionRef: string,
  cost: CostResult,
  pricing: PricingResult,
): CommercialTableModel {
  return {
    kind: "executive_profitability",
    title: "Tabla ejecutiva de rentabilidad",
    versionRef,
    headers: ["KPI", "Valor"],
    rows: [
      { cells: ["Costo total", money(cost.totalCost)] },
      { cells: ["Costo unitario", money(cost.unitCost)] },
      { cells: ["Precio lista", money(pricing.listPrice)] },
      { cells: ["Precio neto", money(pricing.netPrice)] },
      { cells: ["Margen bruto", pct(pricing.grossMarginPct)] },
      { cells: ["Margen de contribución", pct(pricing.contributionMarginPct)] },
      { cells: ["Margen operativo", pct(pricing.operatingMarginPct)] },
      {
        cells: [
          "Payback (meses)",
          pricing.paybackMonths != null ? String(pricing.paybackMonths) : "—",
        ],
      },
      {
        cells: [
          "Headroom de descuento",
          pct(pricing.discountHeadroomPct),
        ],
      },
    ],
    footnotes: [`Congelado a versión ${versionRef}`],
  };
}

export function tableToPlainText(table: CommercialTableModel): string {
  const lines = [
    table.title,
    table.headers.join("\t"),
    ...table.rows.map((r) => r.cells.join("\t")),
  ];
  if (table.footnotes?.length) {
    lines.push("", ...table.footnotes);
  }
  return lines.join("\n");
}

export function tableToHtml(table: CommercialTableModel): string {
  const head = table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const body = table.rows
    .map(
      (r) =>
        `<tr>${r.cells.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`,
    )
    .join("");
  return `<table><caption>${escapeHtml(table.title)}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function copyTableToClipboard(
  table: CommercialTableModel,
): Promise<void> {
  const plain = tableToPlainText(table);
  const html = tableToHtml(table);

  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    const item = new ClipboardItem({
      "text/plain": new Blob([plain], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" }),
    });
    await navigator.clipboard.write([item]);
    return;
  }

  await navigator.clipboard.writeText(plain);
}
