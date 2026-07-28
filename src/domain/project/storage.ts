import type { UserProject } from "./types";

const KEY = "meridian.userProjects.v1";
const ACTIVE_KEY = "meridian.activeProjectId";

function normalizeProject(p: UserProject): UserProject {
  const currency = p.currency === "COP" ? "COP" : "USD";
  return {
    ...p,
    currency,
    resources: (p.resources ?? []).map((r) => ({
      ...r,
      currency: r.currency === "COP" ? "COP" : "USD",
    })),
  };
}

export function listProjects(): UserProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UserProject[];
    return Array.isArray(parsed) ? parsed.map(normalizeProject) : [];
  } catch {
    return [];
  }
}

export function getProject(id: string): UserProject | null {
  return listProjects().find((p) => p.id === id) ?? null;
}

export function saveProject(project: UserProject): UserProject {
  const next = { ...project, updatedAt: new Date().toISOString() };
  const all = listProjects().filter((p) => p.id !== next.id);
  all.unshift(next);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, 100)));
  return next;
}

export function deleteProject(id: string) {
  const all = listProjects().filter((p) => p.id !== id);
  localStorage.setItem(KEY, JSON.stringify(all));
  if (getActiveProjectId() === id) {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

export function getActiveProjectId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveProjectId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function getActiveProject(): UserProject | null {
  const id = getActiveProjectId();
  if (!id) return null;
  return getProject(id);
}
