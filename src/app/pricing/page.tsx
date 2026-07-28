"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricStrip } from "@/components/ui/metric-strip";
import { Panel } from "@/components/ui/panel";
import type { UserProject } from "@/domain/project/types";
import { validateProjectForPricing } from "@/domain/project/types";
import {
  projectToCostLines,
  projectToDrivers,
} from "@/domain/project/to-engines";
import { calculateCosting, calculatePricing } from "@/domain/engines";
import { formatMoney, formatPct } from "@/lib/utils";

export default function PricingPage() {
  const [project, setProject] = useState<UserProject | null>(null);
  const validation = project ? validateProjectForPricing(project) : null;
  const currency = project?.currency || "USD";

  const computed = useMemo(() => {
    if (!project || !validation?.ok || !project.pricing) return null;
    const cost = calculateCosting(
      projectToCostLines(project),
      projectToDrivers(project),
      project.pricing.expectedVolume,
      project.pricing.contractMonths ?? 12,
    );
    const pricing = calculatePricing(cost, project.pricing);
    return { cost, pricing };
  }, [project, validation?.ok]);

  return (
    <AppShell
      title="Pricing"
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
          title="Pricing incompleto"
          description={validation?.errors[0]}
          actionHref={`/templates/${project.id}`}
          actionLabel="Editar"
        />
      ) : computed ? (
        <div className="space-y-5">
          <MetricStrip
            items={[
              {
                label: "Precio lista",
                value: formatMoney(computed.pricing.listPrice, currency),
              },
              {
                label: "Precio neto",
                value: formatMoney(computed.pricing.netPrice, currency),
              },
              {
                label: "Margen bruto",
                value: formatPct(computed.pricing.grossMarginPct),
              },
              {
                label: "Margen contribución",
                value: formatPct(computed.pricing.contributionMarginPct),
              },
              {
                label: "Descuento efectivo",
                value: formatPct(computed.pricing.effectiveDiscountPct),
              },
              {
                label: "Headroom",
                value: formatPct(computed.pricing.discountHeadroomPct),
              },
            ]}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="Cascada">
              <table className="meridian-table">
                <thead>
                  <tr>
                    <th>Etapa</th>
                    <th>Monto</th>
                    <th>Delta</th>
                  </tr>
                </thead>
                <tbody>
                  {computed.pricing.waterfall.map((w) => (
                    <tr key={w.label + String(w.amount)}>
                      <td className="freeze-col">{w.label}</td>
                      <td className="numeric">
                        {formatMoney(w.amount, currency)}
                      </td>
                      <td className="numeric">
                        {w.delta === 0 ? "—" : formatMoney(w.delta, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
            <Panel title="Parámetros">
              <dl className="space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Método</dt>
                  <dd>{project.pricing?.method}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Moneda</dt>
                  <dd>{currency}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Volumen</dt>
                  <dd className="tabular-nums">
                    {project.pricing?.expectedVolume}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Costo total</dt>
                  <dd className="tabular-nums">
                    {formatMoney(computed.cost.totalCost, currency)}
                  </dd>
                </div>
                {computed.pricing.requiresApproval ? (
                  <div className="flex justify-between">
                    <dt className="text-[var(--color-ink-muted)]">Estado</dt>
                    <dd className="text-[var(--color-warning)]">
                      Requiere aprobación
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-4">
                <Link
                  href="/commercial-tables"
                  className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
                >
                  Tablas comerciales →
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
