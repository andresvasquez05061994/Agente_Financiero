"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricStrip } from "@/components/ui/metric-strip";
import { Panel } from "@/components/ui/panel";
import type { UserProject } from "@/domain/project/types";
import { validateProjectForCosting } from "@/domain/project/types";
import {
  projectToCostLines,
  projectToDrivers,
} from "@/domain/project/to-engines";
import { calculateCosting } from "@/domain/engines";
import { formatMoney, formatPct } from "@/lib/utils";
import { labelNature } from "@/lib/costing-labels";

export default function CostingPage() {
  const [project, setProject] = useState<UserProject | null>(null);
  const validation = project ? validateProjectForCosting(project) : null;

  const result = useMemo(() => {
    if (!project || !validation?.ok) return null;
    const volume =
      project.pricing?.expectedVolume && project.pricing.expectedVolume > 0
        ? project.pricing.expectedVolume
        : project.drivers.find((d) => d.quantity > 0)?.quantity || 1;
    return calculateCosting(
      projectToCostLines(project),
      projectToDrivers(project),
      volume,
      project.pricing?.contractMonths ?? 12,
    );
  }, [project, validation?.ok]);

  return (
    <AppShell
      title="Costeo"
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
          title="Modelo incompleto"
          description={validation?.errors[0]}
          actionHref={`/templates/${project.id}`}
          actionLabel="Editar"
        />
      ) : result ? (
        <div className="space-y-5">
          <MetricStrip
            items={[
              {
                label: "Costo total",
                value: formatMoney(result.totalCost, project.currency || "USD"),
              },
              {
                label: "Costo unitario",
                value: formatMoney(result.unitCost, project.currency || "USD"),
              },
              {
                label: "Mensual",
                value: formatMoney(
                  result.recurringMonthlyCost,
                  project.currency || "USD",
                ),
              },
              {
                label: "Anual",
                value: formatMoney(result.annualCost, project.currency || "USD"),
              },
              {
                label: "Único",
                value: formatMoney(result.oneTimeCost, project.currency || "USD"),
              },
              {
                label: "Contrato",
                value: formatMoney(
                  result.contractCost,
                  project.currency || "USD",
                ),
              },
            ]}
          />
          <Panel title="Composición">
            <div className="overflow-auto">
              <table className="meridian-table">
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th>Categoría</th>
                    <th>Naturaleza</th>
                    <th>Monto</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {result.composition.map((c) => (
                    <tr key={c.id}>
                      <td className="freeze-col">{c.label}</td>
                      <td>{c.category}</td>
                      <td>{labelNature(c.nature)}</td>
                      <td className="numeric">
                        {formatMoney(c.amount, project.currency || "USD")}
                      </td>
                      <td className="numeric">
                        {formatPct(c.sharePct / 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Link
            href="/pricing"
            className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
          >
            Pricing →
          </Link>
        </div>
      ) : null}
    </AppShell>
  );
}
