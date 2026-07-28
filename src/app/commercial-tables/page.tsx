"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { CommercialTablePreview } from "@/components/commercial/commercial-table-preview";
import { EmptyState } from "@/components/ui/empty-state";
import type { UserProject } from "@/domain/project/types";
import {
  consolidatedCurrency,
  validateProjectForPricing,
} from "@/domain/project/types";
import {
  projectToCostLines,
  projectToDrivers,
} from "@/domain/project/to-engines";
import {
  buildCostStructure,
  buildExecutiveProfitability,
  buildInvestmentSummary,
  buildPricingWaterfallTable,
  calculateCosting,
  calculatePricing,
} from "@/domain/engines";

export default function CommercialTablesPage() {
  const [project, setProject] = useState<UserProject | null>(null);
  const validation = project ? validateProjectForPricing(project) : null;

  const tables = useMemo(() => {
    if (!project || !validation?.ok || !project.pricing) return [];
    const versionRef = `${project.id}-v1`;
    const currency = consolidatedCurrency(project) || project.currency || "USD";
    const cost = calculateCosting(
      projectToCostLines(project),
      projectToDrivers(project),
      project.pricing.expectedVolume,
      project.pricing.contractMonths ?? 12,
    );
    const pricing = calculatePricing(cost, project.pricing);
    return [
      buildInvestmentSummary(
        versionRef,
        cost,
        pricing,
        project.clientName || project.title || "Cliente",
        currency,
      ),
      buildCostStructure(versionRef, cost, currency),
      buildPricingWaterfallTable(versionRef, pricing, currency),
      buildExecutiveProfitability(versionRef, cost, pricing, currency),
    ];
  }, [project, validation?.ok]);

  return (
    <AppShell
      title="Tablas comerciales"
      actions={<ProjectSwitcher onChange={setProject} />}
    >
      {!project ? (
        <EmptyState
          title="Sin proyecto"
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : !validation?.ok ? (
        <EmptyState
          title="No disponible"
          description={validation?.errors[0]}
          actionHref={`/templates/${project.id}`}
          actionLabel="Editar"
        />
      ) : (
        <div className="space-y-4">
          {tables.map((table) => (
            <CommercialTablePreview key={table.kind} table={table} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
