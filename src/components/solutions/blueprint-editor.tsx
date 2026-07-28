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
}: {
  initial: SolutionBlueprint;
  warnings?: string[];
}) {
  const [blueprint, setBlueprint] = useState(initial);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
          rationale: "",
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
    setSavedMsg("Guardado");
    setError(null);
  }

  async function onImportExcel(file: File) {
    const buffer = await file.arrayBuffer();
    try {
      const imported = importBlueprintFromExcel(buffer, blueprint);
      setBlueprint(imported);
      setError(null);
      setSavedMsg(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al importar.");
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      <Panel
        title={blueprint.title || "Blueprint"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {savedMsg ? (
              <span className="text-[12px] text-[var(--color-ink-muted)]">
                {savedMsg}
              </span>
            ) : null}
            <Button variant="secondary" onClick={addResource}>
              + Recurso
            </Button>
            <Button variant="secondary" onClick={() => downloadExcel(blueprint)}>
              Excel
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              Importar
            </Button>
            <Button
              variant="secondary"
              onClick={() => downloadBlueprintJson(blueprint)}
            >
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
        <div className="mb-3 text-[12px] text-[var(--color-ink-muted)]">
          {blueprint.industry} · {totals.lines} recursos ·{" "}
          {formatMoney(totals.total)}
        </div>

        {blueprint.summary ? (
          <p className="mb-4 max-w-4xl text-[13px] text-[var(--color-ink-secondary)]">
            {blueprint.summary}
          </p>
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
                  <td>
                    <input
                      className="w-24 bg-transparent outline-none"
                      value={r.resourceType}
                      onChange={(e) =>
                        updateResource(r.id, {
                          resourceType: e.target
                            .value as TechnicalResource["resourceType"],
                        })
                      }
                    />
                  </td>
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
                      className="bg-transparent outline-none"
                      value={r.behavior}
                      onChange={(e) =>
                        updateResource(r.id, {
                          behavior: e.target
                            .value as TechnicalResource["behavior"],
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
                      className="bg-transparent outline-none"
                      value={r.nature}
                      onChange={(e) =>
                        updateResource(r.id, {
                          nature: e.target
                            .value as TechnicalResource["nature"],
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
                      className="bg-transparent outline-none"
                      value={r.timing}
                      onChange={(e) =>
                        updateResource(r.id, {
                          timing: e.target
                            .value as TechnicalResource["timing"],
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
                      className="bg-transparent outline-none"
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
                  <td className="text-[12px] text-[var(--color-ink-muted)]">
                    {r.confidence}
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

        <Panel title="Supuestos">
          <ul className="space-y-2 text-[13px]">
            {blueprint.assumptions.map((a) => (
              <li
                key={a.id}
                className="flex justify-between gap-2 border-b border-[var(--color-border)] pb-2"
              >
                <span>{a.label}</span>
                <span className="tabular-nums text-[var(--color-ink-muted)]">
                  {String(a.value)}
                  {a.unit ? ` ${a.unit}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
