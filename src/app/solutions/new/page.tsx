"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { WarningBanner } from "@/components/ui/warning-banner";
import type { SolutionBlueprint } from "@/domain/solution-intake/types";
import { blueprintToProject, createBlankProject } from "@/domain/project/types";
import { saveProject, setActiveProjectId } from "@/domain/project/storage";

type Mode = "prompt" | "url" | "blank";

export default function NewSolutionPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("prompt");
  const [prompt, setPrompt] = useState("");
  const [url, setUrl] = useState("");
  const [industryHint, setIndustryHint] = useState<
    "auto" | "technology" | "logistics" | "auto_insurance_us"
  >("auto");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  function goToProject(id: string) {
    setActiveProjectId(id);
    router.push(`/templates/${id}`);
  }

  function onBlank() {
    const project = createBlankProject({
      title: "",
      analysisMode: "manual",
      sourceType: "blank",
    });
    saveProject(project);
    goToProject(project.id);
  }

  async function onAnalyze() {
    setLoading(true);
    setErrors([]);
    try {
      const res = await fetch("/api/solutions/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: mode === "blank" ? "prompt" : mode,
          prompt: prompt.trim() || undefined,
          url: url.trim() || undefined,
          industryHint,
        }),
      });
      const data = (await res.json()) as {
        blueprint?: SolutionBlueprint;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok || !data.blueprint) {
        setErrors([data.error || "No se pudo analizar la solución."]);
        return;
      }
      const project = blueprintToProject(data.blueprint);
      // Forzar ausencia de montos inventados
      project.resources = project.resources.map((r) => ({
        ...r,
        estimatedQuantity: 0,
        unitCostEstimate: 0,
      }));
      project.drivers = project.drivers.map((d) => ({ ...d, quantity: 0 }));
      saveProject(project);
      if (data.warnings?.length) {
        sessionStorage.setItem(
          `meridian.project.warnings.${project.id}`,
          JSON.stringify(data.warnings),
        );
      }
      goToProject(project.id);
    } catch (e) {
      setErrors([
        e instanceof Error ? e.message : "Error de red al analizar.",
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell
      title="Nuevo proyecto"
      subtitle="Ingresa las características del proyecto. La IA solo puede proponer estructura (sin inventar costos ni volúmenes)."
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <WarningBanner items={errors} />

        <Panel title="¿Cómo quieres empezar?">
          <div className="mb-4 flex flex-wrap gap-2">
            <Button
              variant={mode === "prompt" ? "primary" : "secondary"}
              onClick={() => setMode("prompt")}
            >
              Desde prompt
            </Button>
            <Button
              variant={mode === "url" ? "primary" : "secondary"}
              onClick={() => setMode("url")}
            >
              Desde URL
            </Button>
            <Button
              variant={mode === "blank" ? "primary" : "secondary"}
              onClick={() => setMode("blank")}
            >
              En blanco
            </Button>
          </div>

          {mode === "blank" ? (
            <div className="space-y-4">
              <p className="text-[13px] text-[var(--color-ink-secondary)]">
                Plantilla vacía. Tú defines cliente, recursos, drivers, supuestos
                y pricing. No se precarga ningún dato financiero.
              </p>
              <Button onClick={onBlank}>Crear plantilla en blanco</Button>
            </div>
          ) : (
            <>
              <label className="mb-3 block text-[12px] text-[var(--color-ink-muted)]">
                Industria (opcional — solo clasificación)
                <select
                  className="field mt-1"
                  value={industryHint}
                  onChange={(e) =>
                    setIndustryHint(e.target.value as typeof industryHint)
                  }
                >
                  <option value="auto">Detectar por texto</option>
                  <option value="technology">Tecnología</option>
                  <option value="logistics">Logística y entregas</option>
                  <option value="auto_insurance_us">
                    Seguros de vehículos (EE.UU.)
                  </option>
                </select>
              </label>

              {mode === "prompt" ? (
                <label className="block text-[12px] text-[var(--color-ink-muted)]">
                  Características del proyecto
                  <textarea
                    className="field mt-1 min-h-[200px]"
                    placeholder="Describe alcance, capacidades, integraciones, restricciones. No hace falta poner costos; los capturarás después."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <label className="block text-[12px] text-[var(--color-ink-muted)]">
                    URL
                    <input
                      className="field mt-1"
                      placeholder="https://"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                  </label>
                  <label className="block text-[12px] text-[var(--color-ink-muted)]">
                    Contexto adicional (opcional)
                    <textarea
                      className="field mt-1 min-h-[100px]"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                  </label>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-[11px] text-[var(--color-ink-muted)]">
                  La IA actúa como arquitecto técnico: garantiza dominios críticos
                  de costo (sin inventar montos). Tú capturas cantidades y tarifas.
                </p>
                <Button onClick={onAnalyze} disabled={loading}>
                  {loading ? "Evaluando arquitectura…" : "Evaluar solución"}
                </Button>
              </div>
            </>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
