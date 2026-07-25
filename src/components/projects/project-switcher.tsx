"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getActiveProjectId,
  listProjects,
  setActiveProjectId,
} from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";

export function ProjectSwitcher({
  onChange,
}: {
  onChange?: (project: UserProject | null) => void;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<UserProject[]>([]);
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    const all = listProjects();
    setProjects(all);
    const current = getActiveProjectId() ?? all[0]?.id ?? "";
    setActiveId(current);
    if (current) setActiveProjectId(current);
    onChange?.(all.find((p) => p.id === current) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!projects.length) {
    return (
      <button
        type="button"
        className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-1.5 text-[13px]"
        onClick={() => router.push("/solutions/new")}
      >
        Crear proyecto
      </button>
    );
  }

  return (
    <select
      className="max-w-[280px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-1.5 text-[13px]"
      value={activeId}
      onChange={(e) => {
        const id = e.target.value;
        setActiveId(id);
        setActiveProjectId(id);
        onChange?.(projects.find((p) => p.id === id) ?? null);
      }}
    >
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {(p.title || "Sin título") +
            (p.clientName ? ` · ${p.clientName}` : "")}
        </option>
      ))}
    </select>
  );
}
