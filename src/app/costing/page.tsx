"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricStrip } from "@/components/ui/metric-strip";
import { Panel } from "@/components/ui/panel";
import type { UserProject } from "@/domain/project/types";
import {
  projectCurrencies,
  validateProjectForCosting,
} from "@/domain/project/types";
import {
  projectToCostLines,
  projectToDrivers,
} from "@/domain/project/to-engines";
import { calculateCosting } from "@/domain/engines";
import { formatMoney, formatPct } from "@/lib/utils";
import { labelBehavior, resourceCurrency } from "@/lib/costing-labels";

export default function CostingPage() {
  const [project, setProject] = useState<UserProject | null>(null);
  const validation = project ? validateProjectForCosting(project) : null;

  const groups = useMemo(() => {
    if (!project || !validation?.ok) return [];
    const volume =
      project.pricing?.expectedVolume && project.pricing.expectedVolume > 0
        ? project.pricing.expectedVolume
        : project.drivers.find((d) => d.quantity > 0)?.quantity || 1;
    const months = project.pricing?.contractMonths ?? 12;
    const drivers = projectToDrivers(project);

    return projectCurrencies(project).map((currency) => {
      const subset: UserProject = {
        ...project,
        currency,
        resources: project.resources.filter(
          (r) => resourceCurrency(r.currency, project.currency || "USD") === currency,
        ),
      };
      return {
        currency,
        result: calculateCosting(
          projectToCostLines(subset),
          drivers,
          volume,
          months,
        ),
        resources: subset.resources,
      };
    });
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
      ) : (
        <div className="space-y-5">
          {groups.map(({ currency, result, resources }) => (
            <div key={currency} className="space-y-4">
              <MetricStrip
                items={[
                  {
                    label: `Total ${currency}`,
                    value: formatMoney(result.totalCost, currency),
                  },
                  {
                    label: "Unitario",
                    value: formatMoney(result.unitCost, currency),
                  },
                  {
                    label: "Mensual",
                    value: formatMoney(result.recurringMonthlyCost, currency),
                  },
                  {
                    label: "Anual",
                    value: formatMoney(result.annualCost, currency),
                  },
                  {
                    label: "Único",
                    value: formatMoney(result.oneTimeCost, currency),
                  },
                ]}
              />
              <Panel title={`Composición · ${currency}`}>
                <div className="overflow-auto">
                  <table className="meridian-table">
                    <thead>
                      <tr>
                        <th>Concepto</th>
                        <th>Categoría</th>
                        <th>Moneda</th>
                        <th>Tipo</th>
                        <th>Monto</th>
                        <th>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.composition.map((c) => {
                        const source = resources.find((r) => r.id === c.id);
                        return (
                          <tr key={c.id}>
                            <td className="freeze-col">{c.label}</td>
                            <td>{c.category}</td>
                            <td>{currency}</td>
                            <td>
                              {source
                                ? labelBehavior(source.behavior)
                                : "—"}
                            </td>
                            <td className="numeric">
                              {formatMoney(c.amount, currency)}
                            </td>
                            <td className="numeric">
                              {formatPct(c.sharePct / 100)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          ))}
          <Link
            href="/pricing"
            className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
          >
            Pricing →
          </Link>
        </div>
      )}
    </AppShell>
  );
}
