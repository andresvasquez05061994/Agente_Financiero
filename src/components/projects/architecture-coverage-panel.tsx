"use client";

import {
  assessArchitectureCoverage,
} from "@/domain/solution-intake/architecture-coverage";
import type { TechnicalResource } from "@/domain/solution-intake/types";
import type { IndustryCode } from "@/domain/types";
import { Panel } from "@/components/ui/panel";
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
  const report = assessArchitectureCoverage(
    resources,
    industry || "technology",
  );

  if (!report.missingCritical.length) return null;

  return (
    <Panel
      title="Dominios críticos pendientes"
      actions={
        <Button variant="secondary" onClick={onEnsureCritical}>
          Agregar faltantes
        </Button>
      }
    >
      <ul className="space-y-1 text-[13px] text-[var(--color-ink-secondary)]">
        {report.missingCritical.map((item) => (
          <li key={item.domainId}>· {item.label}</li>
        ))}
      </ul>
    </Panel>
  );
}
