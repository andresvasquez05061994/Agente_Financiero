"use client";

import {
  assessArchitectureCoverage,
  type CoverageReport,
} from "@/domain/solution-intake/architecture-coverage";
import type { TechnicalResource } from "@/domain/solution-intake/types";
import type { IndustryCode } from "@/domain/types";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";

export function ArchitectureCoveragePanel({
  resources,
  industry,
  onEnsureCritical,
}: {
  resources: TechnicalResource[];
  industry: IndustryCode | "";
  onEnsureCritical: () => void;
}) {
  const report: CoverageReport = assessArchitectureCoverage(
    resources,
    industry || "technology",
  );

  return (
    <Panel
      title="Cobertura arquitectónica de costos"
      description="Checklist de dominios que un arquitecto senior exige antes de cotizar. Omitir uno impacta margen y riesgo de negocio."
      actions={
        report.missingCritical.length ? (
          <Button variant="secondary" onClick={onEnsureCritical}>
            Agregar críticos faltantes
          </Button>
        ) : null
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px]">
        <StatusBadge
          tone={
            report.scorePct >= 85
              ? "success"
              : report.scorePct >= 60
                ? "warning"
                : "danger"
          }
        >
          Cobertura estructural {report.scorePct}%
        </StatusBadge>
        {report.missingCritical.length ? (
          <StatusBadge tone="danger">
            {report.missingCritical.length} crítico(s) sin línea
          </StatusBadge>
        ) : (
          <StatusBadge tone="success">Críticos cubiertos</StatusBadge>
        )}
      </div>
      <p className="mb-3 text-[12px] text-[var(--color-ink-secondary)]">
        {report.businessImpactNote}
      </p>
      <div className="overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)]">
        <table className="meridian-table">
          <thead>
            <tr>
              <th>Dominio</th>
              <th>Criticidad</th>
              <th>Estado</th>
              <th>Por qué importa</th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item) => (
              <tr key={item.domainId}>
                <td className="freeze-col font-medium">{item.label}</td>
                <td>
                  {item.critical ? (
                    <StatusBadge tone="warning">Crítico</StatusBadge>
                  ) : (
                    <StatusBadge>Opcional</StatusBadge>
                  )}
                </td>
                <td>
                  {item.covered ? (
                    <StatusBadge tone="success">Cubierto</StatusBadge>
                  ) : (
                    <StatusBadge tone="danger">Falta</StatusBadge>
                  )}
                </td>
                <td className="max-w-md text-[12px] text-[var(--color-ink-secondary)]">
                  {item.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
