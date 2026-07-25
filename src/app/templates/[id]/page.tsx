"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { ProjectEditor } from "@/components/projects/project-editor";
import { WarningBanner } from "@/components/ui/warning-banner";
import { getProject, setActiveProjectId } from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";

export default function TemplateEditorPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<UserProject | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const found = getProject(params.id);
    if (!found) {
      setMissing(true);
      return;
    }
    setActiveProjectId(found.id);
    setProject(found);
    try {
      const raw = sessionStorage.getItem(
        `meridian.project.warnings.${found.id}`,
      );
      if (raw) setWarnings(JSON.parse(raw) as string[]);
    } catch {
      /* ignore */
    }
  }, [params.id]);

  if (missing) {
    return (
      <AppShell title="Plantilla no encontrada">
        <p className="text-[13px] text-[var(--color-ink-muted)]">
          No existe esa plantilla.{" "}
          <Link href="/solutions/new" className="text-[var(--color-accent)]">
            Crear nueva
          </Link>
        </p>
      </AppShell>
    );
  }

  if (!project) {
    return (
      <AppShell title="Cargando…">
        <p className="text-[13px] text-[var(--color-ink-muted)]">Cargando…</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Editor de plantilla"
      subtitle="Captura características, costos y pricing. Guarda cuando esté listo."
      actions={
        <>
          <Link href="/costing">
            <Button variant="secondary">Ir a costing</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="secondary">Ir a pricing</Button>
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <WarningBanner
          items={[
            ...warnings,
            "Los ceros significan 'sin capturar', no un costo real. Completa cada celda con tus datos.",
          ]}
        />
        <ProjectEditor initial={project} />
      </div>
    </AppShell>
  );
}
