"use client";

import { useMemo, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { PricingConfigInput } from "@/domain/types";
import type { TechnicalResource } from "@/domain/solution-intake/types";
import {
  downloadExcel,
  importBlueprintFromExcel,
} from "@/domain/solution-intake/excel";
import type { SolutionBlueprint } from "@/domain/solution-intake/types";
import {
  type UserProject,
  validateProjectForCosting,
  validateProjectForPricing,
} from "@/domain/project/types";
import { saveProject, setActiveProjectId } from "@/domain/project/storage";
import { defaultPricingDraft } from "@/domain/project/to-engines";
import { ensureArchitectureCompleteness } from "@/domain/solution-intake/architecture-coverage";
import { ArchitectureCoveragePanel } from "@/components/projects/architecture-coverage-panel";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { WarningBanner } from "@/components/ui/warning-banner";
import { formatMoney } from "@/lib/utils";
import {
  BEHAVIOR_OPTIONS,
  CURRENCY_OPTIONS,
  FREQUENCY_OPTIONS,
  NATURE_OPTIONS,
  PRICING_METHOD_OPTIONS,
  TIMING_OPTIONS,
  type ProjectCurrency,
} from "@/lib/costing-labels";

function projectToBlueprint(project: UserProject): SolutionBlueprint {
  return {
    id: project.id,
    title: project.title,
    summary: project.description,
    industry: project.industry || "technology",
    useCase: project.useCase,
    segment: project.segment,
    sourceType: project.sourceType === "blank" ? "prompt" : project.sourceType,
    sourceText: project.sourceText,
    sourceUrl: project.sourceUrl,
    analysisMode: project.analysisMode === "manual" ? "heuristic" : project.analysisMode,
    technicalCapabilities: project.technicalCapabilities,
    resources: project.resources,
    drivers: project.drivers,
    assumptions: project.assumptions,
    risks: project.risks,
    openQuestions: project.openQuestions,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export function ProjectEditor({ initial }: { initial: UserProject }) {
  const [project, setProject] = useState<UserProject>({
    ...initial,
    currency: initial.currency === "COP" ? "COP" : "USD",
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const currency = project.currency || "USD";

  const costingCheck = useMemo(
    () => validateProjectForCosting(project),
    [project],
  );
  const pricingCheck = useMemo(
    () => validateProjectForPricing(project),
    [project],
  );

  const total = useMemo(
    () =>
      project.resources.reduce(
        (acc, r) => acc + r.estimatedQuantity * r.unitCostEstimate,
        0,
      ),
    [project.resources],
  );

  function patch(p: Partial<UserProject>) {
    setProject((prev) => ({ ...prev, ...p, updatedAt: new Date().toISOString() }));
    setSavedMsg(null);
  }

  function updateResource(id: string, next: Partial<TechnicalResource>) {
    patch({
      resources: project.resources.map((r) =>
        r.id === id ? { ...r, ...next } : r,
      ),
    });
  }

  function addResource() {
    patch({
      resources: [
        ...project.resources,
        {
          id: `res-${Date.now()}`,
          name: "",
          category: "",
          resourceType: "other",
          unit: "",
          estimatedQuantity: 0,
          unitCostEstimate: 0,
          behavior: "fixed",
          nature: "direct",
          timing: "recurring",
          frequency: "monthly",
          confidence: "low",
          rationale: "Agregado por el usuario",
          editable: true,
        },
      ],
    });
  }

  function removeResource(id: string) {
    const target = project.resources.find((r) => r.id === id);
    const label = target?.name?.trim() || "este concepto";
    if (
      typeof window !== "undefined" &&
      !window.confirm(`¿Eliminar el concepto «${label}» de la plantilla?`)
    ) {
      return;
    }
    patch({
      resources: project.resources.filter((x) => x.id !== id),
    });
  }

  function ensurePricing(): PricingConfigInput {
    return project.pricing ?? defaultPricingDraft();
  }

  function patchPricing(next: Partial<PricingConfigInput>) {
    patch({ pricing: { ...ensurePricing(), ...next } });
  }

  function onSave() {
    const saved = saveProject(project);
    setActiveProjectId(saved.id);
    setProject(saved);
    setSavedMsg(`Guardado · ${new Date(saved.updatedAt).toLocaleString()}`);
    setMessages([]);
  }

  async function onImportExcel(file: File) {
    const buffer = await file.arrayBuffer();
    try {
      const imported = importBlueprintFromExcel(buffer, projectToBlueprint(project));
      patch({
        title: imported.title || project.title,
        description: imported.summary || project.description,
        industry: imported.industry,
        resources: imported.resources,
        drivers: imported.drivers,
        assumptions: imported.assumptions,
      });
      setMessages([
        "Estructura importada desde Excel. Verifica que cantidades y costos sean los tuyos.",
      ]);
    } catch (e) {
      setMessages([
        e instanceof Error ? e.message : "No se pudo importar el Excel.",
      ]);
    }
  }

  return (
    <div className="space-y-4">
      <WarningBanner items={[...messages, ...costingCheck.errors.slice(0, 4)]} />

      <Panel
        title="Datos del proyecto"
        description="Solo información que tú captures. Nada se inventa."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => downloadExcel(projectToBlueprint(project))}>
              Exportar Excel
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              Importar Excel
            </Button>
            <Button onClick={onSave}>Guardar plantilla</Button>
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
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Nombre del proyecto *">
            <input
              className="field"
              value={project.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Ej. Modelo comercial cliente X"
            />
          </Field>
          <Field label="Cliente *">
            <input
              className="field"
              value={project.clientName}
              onChange={(e) => patch({ clientName: e.target.value })}
              placeholder="Razón social / nombre comercial"
            />
          </Field>
          <Field label="Oportunidad">
            <input
              className="field"
              value={project.opportunityName}
              onChange={(e) => patch({ opportunityName: e.target.value })}
              placeholder="Nombre interno de la oportunidad"
            />
          </Field>
          <Field label="Industria *">
            <select
              className="field"
              value={project.industry}
              onChange={(e) =>
                patch({
                  industry: e.target.value as UserProject["industry"],
                })
              }
            >
              <option value="">Seleccionar…</option>
              <option value="technology">Tecnología</option>
              <option value="logistics">Logística y entregas</option>
              <option value="auto_insurance_us">
                Seguros de vehículos (EE.UU.)
              </option>
            </select>
          </Field>
          <Field label="Moneda *">
            <select
              className="field"
              value={currency}
              onChange={(e) =>
                patch({ currency: e.target.value as ProjectCurrency })
              }
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Caso de uso">
            <input
              className="field"
              value={project.useCase}
              onChange={(e) => patch({ useCase: e.target.value })}
            />
          </Field>
          <Field label="Segmento">
            <input
              className="field"
              value={project.segment}
              onChange={(e) => patch({ segment: e.target.value })}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Descripción / alcance">
              <textarea
                className="field min-h-[88px]"
                value={project.description}
                onChange={(e) => patch({ description: e.target.value })}
                placeholder="Describe el alcance con hechos del proyecto"
              />
            </Field>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
          <StatusBadge>
            {project.resources.length} conceptos ·{" "}
            {formatMoney(total, currency)} · {currency}
          </StatusBadge>
          {savedMsg ? <StatusBadge tone="success">{savedMsg}</StatusBadge> : null}
          <StatusBadge tone={costingCheck.ok ? "success" : "warning"}>
            Costeo: {costingCheck.ok ? "listo" : "incompleto"}
          </StatusBadge>
          <StatusBadge tone={pricingCheck.ok ? "success" : "warning"}>
            Pricing: {pricingCheck.ok ? "listo" : "incompleto"}
          </StatusBadge>
        </div>
      </Panel>

      <ArchitectureCoveragePanel
        resources={project.resources}
        industry={project.industry}
        onEnsureCritical={() => {
          const { resources, addedDomainIds } = ensureArchitectureCompleteness(
            project.resources,
            project.industry || "technology",
          );
          patch({ resources });
          setMessages(
            addedDomainIds.length
              ? [
                  `Se agregaron ${addedDomainIds.length} dominio(s) crítico(s) sin montos. Complétalos antes de cotizar.`,
                ]
              : ["La cobertura crítica ya estaba completa."],
          );
        }}
      />

      <Panel
        title="Plantilla de costeo"
        description={`Conceptos en ${currency}. Agrega o elimina filas. Cantidad y costo unitario los capturas tú.`}
        actions={
          <Button variant="secondary" onClick={addResource}>
            + Agregar concepto
          </Button>
        }
      >
        <div className="overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)]">
          <table className="meridian-table">
            <thead>
              <tr>
                <th>Concepto *</th>
                <th>Categoría *</th>
                <th>Unidad *</th>
                <th>Cantidad *</th>
                <th>Costo unit. ({currency}) *</th>
                <th>Total ({currency})</th>
                <th>Comportamiento</th>
                <th>Naturaleza</th>
                <th>Temporalidad</th>
                <th>Frecuencia</th>
                <th>Driver</th>
                <th className="sticky-action">Acción</th>
              </tr>
            </thead>
            <tbody>
              {!project.resources.length ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-8 text-center text-[var(--color-ink-muted)]"
                  >
                    Sin conceptos. Usa «+ Agregar concepto» o genera estructura
                    desde Nuevo proyecto (sin montos).
                  </td>
                </tr>
              ) : (
                project.resources.map((r) => (
                  <tr key={r.id}>
                    <td className="freeze-col min-w-[160px]">
                      <input
                        className="w-full bg-transparent outline-none"
                        value={r.name}
                        placeholder="Nombre del concepto"
                        onChange={(e) =>
                          updateResource(r.id, { name: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="w-28 bg-transparent outline-none"
                        value={r.category}
                        placeholder="Categoría"
                        onChange={(e) =>
                          updateResource(r.id, { category: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="w-20 bg-transparent outline-none"
                        value={r.unit}
                        placeholder="ej. FTE"
                        onChange={(e) =>
                          updateResource(r.id, { unit: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        className="w-20 bg-transparent text-right outline-none"
                        value={r.estimatedQuantity || ""}
                        placeholder="—"
                        onChange={(e) =>
                          updateResource(r.id, {
                            estimatedQuantity: Number(e.target.value || 0),
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        className="w-24 bg-transparent text-right outline-none"
                        value={r.unitCostEstimate || ""}
                        placeholder="—"
                        onChange={(e) =>
                          updateResource(r.id, {
                            unitCostEstimate: Number(e.target.value || 0),
                          })
                        }
                      />
                    </td>
                    <td className="numeric">
                      {formatMoney(
                        r.estimatedQuantity * r.unitCostEstimate,
                        currency,
                      )}
                    </td>
                    <td>
                      <select
                        className="bg-transparent text-[12px]"
                        value={r.behavior}
                        onChange={(e) =>
                          updateResource(r.id, {
                            behavior: e.target
                              .value as TechnicalResource["behavior"],
                          })
                        }
                      >
                        {BEHAVIOR_OPTIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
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
                            nature: e.target
                              .value as TechnicalResource["nature"],
                          })
                        }
                      >
                        {NATURE_OPTIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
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
                            timing: e.target
                              .value as TechnicalResource["timing"],
                          })
                        }
                      >
                        {TIMING_OPTIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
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
                        {FREQUENCY_OPTIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        className="w-24 bg-transparent outline-none"
                        value={r.driverCode ?? ""}
                        placeholder="Código"
                        onChange={(e) =>
                          updateResource(r.id, {
                            driverCode: e.target.value || undefined,
                          })
                        }
                      />
                    </td>
                    <td className="sticky-action">
                      <button
                        type="button"
                        title="Eliminar concepto"
                        aria-label={`Eliminar ${r.name || "concepto"}`}
                        className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-[12px] font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                        onClick={() => removeResource(r.id)}
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Drivers"
          description="Volúmenes operativos capturados por ti."
          actions={
            <Button
              variant="secondary"
              onClick={() =>
                patch({
                  drivers: [
                    ...project.drivers,
                    {
                      id: `d-${Date.now()}`,
                      code: "",
                      label: "",
                      unit: "",
                      quantity: 0,
                      source: "Captura del usuario",
                      owner: "",
                    },
                  ],
                })
              }
            >
              + Driver
            </Button>
          }
        >
          <table className="meridian-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Unidad</th>
                <th>Cantidad</th>
                <th className="sticky-action">Acción</th>
              </tr>
            </thead>
            <tbody>
              {project.drivers.map((d) => (
                <tr key={d.id}>
                  <td>
                    <input
                      className="w-24 bg-transparent outline-none"
                      value={d.code}
                      onChange={(e) =>
                        patch({
                          drivers: project.drivers.map((x) =>
                            x.id === d.id ? { ...x, code: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      className="w-full bg-transparent outline-none"
                      value={d.label}
                      onChange={(e) =>
                        patch({
                          drivers: project.drivers.map((x) =>
                            x.id === d.id ? { ...x, label: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      className="w-20 bg-transparent outline-none"
                      value={d.unit}
                      onChange={(e) =>
                        patch({
                          drivers: project.drivers.map((x) =>
                            x.id === d.id ? { ...x, unit: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="w-24 bg-transparent text-right outline-none"
                      value={d.quantity || ""}
                      placeholder="—"
                      onChange={(e) =>
                        patch({
                          drivers: project.drivers.map((x) =>
                            x.id === d.id
                              ? { ...x, quantity: Number(e.target.value || 0) }
                              : x,
                          ),
                        })
                      }
                    />
                  </td>
                  <td className="sticky-action">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-[12px] text-[var(--color-danger)]"
                      onClick={() =>
                        patch({
                          drivers: project.drivers.filter((x) => x.id !== d.id),
                        })
                      }
                    >
                      <Trash2 size={14} />
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel
          title="Pricing (definido por ti)"
          description={`Parámetros en ${currency}. Sin estos no se genera precio.`}
        >
          <div className="grid gap-3">
            <Field label="Método">
              <select
                className="field"
                value={ensurePricing().method}
                onChange={(e) =>
                  patchPricing({
                    method: e.target.value as PricingConfigInput["method"],
                  })
                }
              >
                {PRICING_METHOD_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Volumen esperado *">
                <input
                  type="number"
                  className="field"
                  value={ensurePricing().expectedVolume || ""}
                  placeholder="—"
                  onChange={(e) =>
                    patchPricing({
                      expectedVolume: Number(e.target.value || 0),
                    })
                  }
                />
              </Field>
              <Field label="Meses contrato">
                <input
                  type="number"
                  className="field"
                  value={ensurePricing().contractMonths ?? ""}
                  placeholder="—"
                  onChange={(e) =>
                    patchPricing({
                      contractMonths: Number(e.target.value || 0),
                    })
                  }
                />
              </Field>
              <Field label="Markup (cost-plus)">
                <input
                  type="number"
                  step="0.01"
                  className="field"
                  value={ensurePricing().markup ?? ""}
                  placeholder="ej. 0.30"
                  onChange={(e) =>
                    patchPricing({
                      markup:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Margen objetivo">
                <input
                  type="number"
                  step="0.01"
                  className="field"
                  value={ensurePricing().targetMargin ?? ""}
                  placeholder="ej. 0.35"
                  onChange={(e) =>
                    patchPricing({
                      targetMargin:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Piso de margen">
                <input
                  type="number"
                  step="0.01"
                  className="field"
                  value={ensurePricing().marginFloor || ""}
                  placeholder="ej. 0.20"
                  onChange={(e) =>
                    patchPricing({
                      marginFloor: Number(e.target.value || 0),
                    })
                  }
                />
              </Field>
              <Field label="Techo descuento">
                <input
                  type="number"
                  step="0.01"
                  className="field"
                  value={ensurePricing().discountCeiling || ""}
                  placeholder="ej. 0.10"
                  onChange={(e) =>
                    patchPricing({
                      discountCeiling: Number(e.target.value || 0),
                    })
                  }
                />
              </Field>
            </div>
          </div>
        </Panel>
      </div>

    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-[12px] text-[var(--color-ink-muted)]">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}
