"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { ProjectEditor } from "@/components/projects/project-editor";
import { getProject, setActiveProjectId } from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";

export default function ProjectEditorPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<UserProject | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const found = getProject(params.id);
    if (!found) {
      setMissing(true);
      return;
    }
    setActiveProjectId(found.id);
    setProject(found);
  }, [params.id]);

  if (missing) {
    return (
      <AppShell title="Proyecto no encontrado">
        <p className="text-[13px] text-[var(--color-ink-muted)]">
          <Link href="/solutions/new" className="text-[var(--color-accent)]">
            Crear proyecto
          </Link>
        </p>
      </AppShell>
    );
  }

  if (!project) {
    return (
      <AppShell title="Proyecto">
        <p className="text-[13px] text-[var(--color-ink-muted)]">Cargando…</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={project.title || "Proyecto"}
      actions={
        <>
          <Link href="/costing">
            <Button variant="secondary">Costeo</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="secondary">Pricing</Button>
          </Link>
          <Link href="/commercial-tables">
            <Button variant="secondary">Tablas</Button>
          </Link>
        </>
      }
    >
      <ProjectEditor initial={project} />
    </AppShell>
  );
}
