"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricStrip } from "@/components/ui/metric-strip";
import { Panel } from "@/components/ui/panel";
import { WarningBanner } from "@/components/ui/warning-banner";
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

  useEffect(() => {
    // ProjectSwitcher hydrates via onChange
  }, []);

  const validation = project ? validateProjectForCosting(project) : null;

  const cost = useMemo(() => {
    if (!project || !validation?.ok || !project.pricing) return null;
    return calculateCosting(
      projectToCostLines(project),
      projectToDrivers(project),
      project.pricing.expectedVolume,
      project.pricing.contractMonths ?? 12,
    );
  }, [project, validation?.ok]);

  // Allow costing without full pricing if volume provided on pricing draft OR use driver sum
  const costLoose = useMemo(() => {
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

  const result = cost ?? costLoose;

  return (
    <AppShell
      title="Workspace de costing"
      subtitle="Cálculo a partir exclusivamente de los datos que capturaste en la plantilla."
      actions={<ProjectSwitcher onChange={setProject} />}
    >
      {!project ? (
        <EmptyState
          title="Selecciona o crea un proyecto"
          description="No hay modelo activo. Crea una plantilla y captura recursos con cantidades y costos reales."
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : (
        <div className="space-y-5">
          <WarningBanner items={validation?.errors ?? []} />
          {!validation?.ok ? (
            <EmptyState
              title="Costing incompleto"
              description="Completa cliente, industria y recursos con cantidad > 0 en el editor de plantilla."
              actionHref={`/templates/${project.id}`}
              actionLabel="Completar plantilla"
            />
          ) : result ? (
            <>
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
                    label: "Mensual recurrente",
                    value: formatMoney(
                      result.recurringMonthlyCost,
                      project.currency || "USD",
                    ),
                  },
                  {
                    label: "Anualizado",
                    value: formatMoney(result.annualCost, project.currency || "USD"),
                  },
                  {
                    label: "One-time",
                    value: formatMoney(result.oneTimeCost, project.currency || "USD"),
                  },
                  {
                    label: "Por contrato",
                    value: formatMoney(result.contractCost, project.currency || "USD"),
                  },
                ]}
              />
              <Panel
                title={`Composición · ${project.title || "Proyecto"} · ${project.currency || "USD"}`}
                description={
                  project.clientName
                    ? `Cliente: ${project.clientName}`
                    : undefined
                }
              >
                <div className="overflow-auto">
                  <table className="meridian-table">
                    <thead>
                      <tr>
                        <th>Línea</th>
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
              <div className="text-[12px]">
                <Link
                  href="/pricing"
                  className="text-[var(--color-accent)] underline-offset-2 hover:underline"
                >
                  Continuar a pricing →
                </Link>
              </div>
            </>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
