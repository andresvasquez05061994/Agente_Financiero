"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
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
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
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
        error?: string;
      };
      if (!res.ok || !data.blueprint) {
        setError(data.error || "No se pudo analizar.");
        return;
      }
      const project = blueprintToProject(data.blueprint);
      project.resources = project.resources.map((r) => ({
        ...r,
        currency: r.currency === "COP" ? "COP" : "USD",
        estimatedQuantity: 0,
        unitCostEstimate: 0,
      }));
      project.drivers = project.drivers.map((d) => ({ ...d, quantity: 0 }));
      project.risks = [];
      project.openQuestions = [];
      saveProject(project);
      goToProject(project.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de red.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Nuevo proyecto">
      <div className="mx-auto max-w-3xl space-y-4">
        {error ? (
          <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
        ) : null}

        <Panel title="Inicio">
          <div className="mb-4 flex flex-wrap gap-2">
            <Button
              variant={mode === "prompt" ? "primary" : "secondary"}
              onClick={() => setMode("prompt")}
            >
              Prompt
            </Button>
            <Button
              variant={mode === "url" ? "primary" : "secondary"}
              onClick={() => setMode("url")}
            >
              URL
            </Button>
            <Button
              variant={mode === "blank" ? "primary" : "secondary"}
              onClick={() => setMode("blank")}
            >
              En blanco
            </Button>
          </div>

          {mode === "blank" ? (
            <Button onClick={onBlank}>Crear</Button>
          ) : (
            <>
              <label className="mb-3 block text-[12px] text-[var(--color-ink-muted)]">
                Industria
                <select
                  className="field mt-1"
                  value={industryHint}
                  onChange={(e) =>
                    setIndustryHint(e.target.value as typeof industryHint)
                  }
                >
                  <option value="auto">Detectar</option>
                  <option value="technology">Tecnología</option>
                  <option value="logistics">Logística</option>
                  <option value="auto_insurance_us">
                    Seguros de vehículos (EE.UU.)
                  </option>
                </select>
              </label>

              {mode === "prompt" ? (
                <label className="block text-[12px] text-[var(--color-ink-muted)]">
                  Características
                  <textarea
                    className="field mt-1 min-h-[200px]"
                    placeholder="Alcance, capacidades, integraciones, restricciones"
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
                    Contexto
                    <textarea
                      className="field mt-1 min-h-[100px]"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                  </label>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <Button onClick={onAnalyze} disabled={loading}>
                  {loading ? "Analizando…" : "Generar estructura"}
                </Button>
              </div>
            </>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
