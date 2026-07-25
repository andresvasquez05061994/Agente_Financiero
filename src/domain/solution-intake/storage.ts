import type { SolutionBlueprint } from "./types";

const KEY = "meridian.solutionBlueprints.v1";

export function listSavedBlueprints(): SolutionBlueprint[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SolutionBlueprint[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSavedBlueprint(id: string): SolutionBlueprint | null {
  return listSavedBlueprints().find((b) => b.id === id) ?? null;
}

export function saveBlueprint(blueprint: SolutionBlueprint): SolutionBlueprint {
  const next = { ...blueprint, updatedAt: new Date().toISOString() };
  const all = listSavedBlueprints().filter((b) => b.id !== next.id);
  all.unshift(next);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, 50)));
  return next;
}

export function deleteBlueprint(id: string) {
  const all = listSavedBlueprints().filter((b) => b.id !== id);
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function downloadBlueprintJson(blueprint: SolutionBlueprint) {
  const blob = new Blob([JSON.stringify(blueprint, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${blueprint.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
