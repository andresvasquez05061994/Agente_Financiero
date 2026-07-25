"use client";

import { useMemo, useRef, useState } from "react";
import type { SolutionBlueprint, TechnicalResource } from "@/domain/solution-intake/types";
import {
  downloadExcel,
  importBlueprintFromExcel,
} from "@/domain/solution-intake/excel";
import {
  downloadBlueprintJson,
  saveBlueprint,
} from "@/domain/solution-intake/storage";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { WarningBanner } from "@/components/ui/warning-banner";
import { formatMoney } from "@/lib/utils";

const behaviors = ["fixed", "variable", "semi_variable", "stepped"] as const;
const natures = [
  "direct",
  "indirect",
  "third_party",
  "overhead",
  "contingency",
] as const;
const timings = ["one_time", "recurring"] as const;
const frequencies = [
  "one_time",
  "monthly",
  "quarterly",
  "annual",
  "per_unit",
  "per_contract",
] as const;

export function BlueprintEditor({
  initial,
  warnings = [],
}: {
  initial: SolutionBlueprint;
  warnings?: string[];
}) {
  const [blueprint, setBlueprint] = useState(initial);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [localWarnings, setLocalWarnings] = useState<string[]>(warnings);
  const fileRef = useRef<HTMLInputElement>(null);

  const totals = useMemo(() => {
    const total = blueprint.resources.reduce(
      (acc, r) => acc + r.estimatedQuantity * r.unitCostEstimate,
      0,
    );
    return { total, lines: blueprint.resources.length };
  }, [blueprint.resources]);

  function updateResource(id: string, patch: Partial<TechnicalResource>) {
    setBlueprint((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === id ? { ...r, ...patch } : r,
      ),
      updatedAt: new Date().toISOString(),
    }));
  }

  function addResource() {
    const n = blueprint.resources.length + 1;
    setBlueprint((prev) => ({
      ...prev,
      resources: [
        ...prev.resources,
        {
          id: `res-manual-${Date.now()}`,
          name: `Nuevo recurso ${n}`,
          category: "General",
          resourceType: "other",
          unit: "USD",
          estimatedQuantity: 1,
          unitCostEstimate: 0,
          behavior: "fixed",
          nature: "direct",
          timing: "recurring",
          frequency: "monthly",
          confidence: "low",
          rationale: "Agregado manualmente",
          editable: true,
        },
      ],
      updatedAt: new Date().toISOString(),
    }));
  }

  function removeResource(id: string) {
    setBlueprint((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  }

  function onSave() {
    const saved = saveBlueprint(blueprint);
    setBlueprint(saved);
    setSavedMsg(`Guardado local · ${new Date(saved.updatedAt).toLocaleString()}`);
  }

  async function onImportExcel(file: File) {
    const buffer = await file.arrayBuffer();
    try {
      const imported = importBlueprintFromExcel(buffer, blueprint);
      setBlueprint(imported);
      setLocalWarnings(["Plantilla importada desde Excel. Revisa cantidades y costos."]);
      setSavedMsg(null);
    } catch (e) {
      setLocalWarnings([
        e instanceof Error ? e.message : "No se pudo importar el Excel.",
      ]);
    }
  }

  return (
    <div className="space-y-4">
      <WarningBanner items={localWarnings} />

      <Panel
        title={blueprint.title}
        description={`${blueprint.industry} · ${blueprint.useCase} · análisis ${blueprint.analysisMode}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={addResource}>
              + Recurso
            </Button>
            <Button variant="secondary" onClick={() => downloadExcel(blueprint)}>
              Exportar Excel
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              Importar Excel
            </Button>
            <Button variant="secondary" onClick={() => downloadBlueprintJson(blueprint)}>
              JSON
            </Button>
            <Button onClick={onSave}>Guardar</Button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImportExcel(f);
                e.target.value = "";
              }}
            />
          </div>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px]">
          <StatusBadge tone="accent">
            {totals.lines} recursos · {formatMoney(totals.total)} estimado
          </StatusBadge>
          <StatusBadge>
            {blueprint.sourceType === "url" ? "Desde URL" : "Desde prompt"}
          </StatusBadge>
          {blueprint.sourceUrl ? (
            <a
              href={blueprint.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--color-accent)] underline-offset-2 hover:underline"
            >
              {blueprint.sourceUrl}
            </a>
          ) : null}
          {savedMsg ? <StatusBadge tone="success">{savedMsg}</StatusBadge> : null}
        </div>

        <p className="mb-4 max-w-4xl text-[13px] text-[var(--color-ink-secondary)]">
          {blueprint.summary}
        </p>

        {blueprint.technicalCapabilities.length ? (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {blueprint.technicalCapabilities.map((c) => (
              <StatusBadge key={c} tone="info">
                {c}
              </StatusBadge>
            ))}
          </div>
        ) : null}

        <div className="overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)]">
          <table className="meridian-table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Categoría</th>
                <th>Tipo</th>
                <th>Cant.</th>
                <th>Costo unit.</th>
                <th>Total</th>
                <th>Comport.</th>
                <th>Naturaleza</th>
                <th>Timing</th>
                <th>Freq.</th>
                <th>Driver</th>
                <th>Conf.</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {blueprint.resources.map((r) => (
                <tr key={r.id}>
                  <td className="freeze-col min-w-[180px]">
                    <input
                      className="w-full bg-transparent outline-none"
                      value={r.name}
                      onChange={(e) =>
                        updateResource(r.id, { name: e.target.value })
                      }
                    />
                    <div className="mt-0.5 max-w-[220px] truncate text-[10px] text-[var(--color-ink-muted)]">
                      {r.rationale}
                    </div>
                  </td>
                  <td>
                    <input
                      className="w-28 bg-transparent outline-none"
                      value={r.category}
                      onChange={(e) =>
                        updateResource(r.id, { category: e.target.value })
                      }
                    />
                  </td>
                  <td className="text-[11px]">{r.resourceType}</td>
                  <td>
                    <input
                      type="number"
                      className="w-20 bg-transparent text-right outline-none"
                      value={r.estimatedQuantity}
                      onChange={(e) =>
                        updateResource(r.id, {
                          estimatedQuantity: Number(e.target.value),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="w-24 bg-transparent text-right outline-none"
                      value={r.unitCostEstimate}
                      onChange={(e) =>
                        updateResource(r.id, {
                          unitCostEstimate: Number(e.target.value),
                        })
                      }
                    />
                  </td>
                  <td className="numeric">
                    {formatMoney(r.estimatedQuantity * r.unitCostEstimate)}
                  </td>
                  <td>
                    <select
                      className="bg-transparent text-[12px]"
                      value={r.behavior}
                      onChange={(e) =>
                        updateResource(r.id, {
                          behavior: e.target.value as TechnicalResource["behavior"],
                        })
                      }
                    >
                      {behaviors.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="bg-transparent text-[12px]"
                      value={r.nature}
                      onChange={(e) =>
                        updateResource(r.id, {
                          nature: e.target.value as TechnicalResource["nature"],
                        })
                      }
                    >
                      {natures.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="bg-transparent text-[12px]"
                      value={r.timing}
                      onChange={(e) =>
                        updateResource(r.id, {
                          timing: e.target.value as TechnicalResource["timing"],
                        })
                      }
                    >
                      {timings.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="bg-transparent text-[12px]"
                      value={r.frequency}
                      onChange={(e) =>
                        updateResource(r.id, {
                          frequency: e.target
                            .value as TechnicalResource["frequency"],
                        })
                      }
                    >
                      {frequencies.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      className="w-24 bg-transparent outline-none"
                      value={r.driverCode ?? ""}
                      onChange={(e) =>
                        updateResource(r.id, {
                          driverCode: e.target.value || undefined,
                        })
                      }
                    />
                  </td>
                  <td>
                    <StatusBadge
                      tone={
                        r.confidence === "high"
                          ? "success"
                          : r.confidence === "medium"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {r.confidence}
                    </StatusBadge>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="text-[11px] text-[var(--color-danger)]"
                      onClick={() => removeResource(r.id)}
                    >
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Drivers">
          <table className="meridian-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Label</th>
                <th>Unidad</th>
                <th>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {blueprint.drivers.map((d) => (
                <tr key={d.id}>
                  <td className="freeze-col">{d.code}</td>
                  <td>{d.label}</td>
                  <td>{d.unit}</td>
                  <td>
                    <input
                      type="number"
                      className="w-24 bg-transparent text-right outline-none"
                      value={d.quantity}
                      onChange={(e) => {
                        const quantity = Number(e.target.value);
                        setBlueprint((prev) => ({
                          ...prev,
                          drivers: prev.drivers.map((x) =>
                            x.id === d.id ? { ...x, quantity } : x,
                          ),
                          updatedAt: new Date().toISOString(),
                        }));
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title="Supuestos y riesgos">
          <ul className="space-y-2 text-[13px]">
            {blueprint.assumptions.map((a) => (
              <li
                key={a.id}
                className="flex justify-between gap-2 border-b border-[var(--color-border)] pb-2"
              >
                <span>
                  {a.label}
                  {a.isCritical ? (
                    <span className="ml-1 text-[10px] text-[var(--color-warning)]">
                      crítico
                    </span>
                  ) : null}
                </span>
                <span className="tabular-nums text-[var(--color-ink-muted)]">
                  {String(a.value)}
                  {a.unit ? ` ${a.unit}` : ""}
                </span>
              </li>
            ))}
          </ul>
          {blueprint.openQuestions.length ? (
            <div className="mt-4">
              <div className="text-[12px] font-medium">Preguntas abiertas</div>
              <ul className="mt-1 list-disc pl-4 text-[12px] text-[var(--color-ink-secondary)]">
                {blueprint.openQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
