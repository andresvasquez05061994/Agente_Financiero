"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricStrip } from "@/components/ui/metric-strip";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { WarningBanner } from "@/components/ui/warning-banner";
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
      title="Workspace de pricing"
      subtitle="El precio se calcula solo con tus parámetros de pricing y costos capturados."
      actions={<ProjectSwitcher onChange={setProject} />}
    >
      {!project ? (
        <EmptyState
          title="Sin proyecto activo"
          description="Crea y completa una plantilla antes de generar pricing."
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : !validation?.ok ? (
        <div className="space-y-4">
          <WarningBanner items={validation?.errors ?? []} />
          <EmptyState
            title="Pricing incompleto"
            description="Define método, volumen, markup o margen objetivo, y completa los costos en la plantilla."
            actionHref={`/templates/${project.id}`}
            actionLabel="Completar plantilla"
          />
        </div>
      ) : computed ? (
        <div className="space-y-5">
          {computed.pricing.requiresApproval ? (
            <WarningBanner items={computed.pricing.approvalReasons} />
          ) : null}
          <MetricStrip
            items={[
              {
                label: "Precio lista",
                value: formatMoney(
                  computed.pricing.listPrice,
                  project.currency || "USD",
                ),
              },
              {
                label: "Precio neto",
                value: formatMoney(
                  computed.pricing.netPrice,
                  project.currency || "USD",
                ),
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
                label: "Headroom dto.",
                value: formatPct(computed.pricing.discountHeadroomPct),
              },
            ]}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="Cascada de descuentos">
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
                        {formatMoney(w.amount, project.currency || "USD")}
                      </td>
                      <td className="numeric">
                        {w.delta === 0
                          ? "—"
                          : formatMoney(w.delta, project.currency || "USD")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
            <Panel title={`Parámetros usados · ${project.currency || "USD"}`}>
              <dl className="space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Método</dt>
                  <dd>{project.pricing?.method}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Moneda</dt>
                  <dd>{project.currency || "USD"}</dd>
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
                    {formatMoney(
                      computed.cost.totalCost,
                      project.currency || "USD",
                    )}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-muted)]">Aprobación</dt>
                  <dd>
                    {computed.pricing.requiresApproval ? (
                      <StatusBadge tone="warning">Requerida</StatusBadge>
                    ) : (
                      <StatusBadge tone="success">Dentro de piso</StatusBadge>
                    )}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 text-[12px]">
                <Link
                  href="/commercial-tables"
                  className="text-[var(--color-accent)] underline-offset-2 hover:underline"
                >
                  Generar tablas comerciales →
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
