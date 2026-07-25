"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectSwitcher } from "@/components/projects/project-switcher";
import { EmptyState } from "@/components/ui/empty-state";
import type { UserProject } from "@/domain/project/types";

export default function ScenariosPage() {
  const [project, setProject] = useState<UserProject | null>(null);

  return (
    <AppShell
      title="Escenarios y sensibilidad"
      subtitle="Los escenarios se construyen sobre tu modelo base, solo con deltas que tú definas."
      actions={<ProjectSwitcher onChange={setProject} />}
    >
      {!project ? (
        <EmptyState
          title="Sin proyecto activo"
          description="Primero crea y completa una plantilla con tus datos."
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : (
        <EmptyState
          title="Escenarios listos para configurar"
          description={`Proyecto activo: ${project.title || "Sin título"}. En la siguiente iteración podrás cargar deltas manuales sobre esta base. No se generan escenarios con cifras inventadas.`}
          actionHref={`/templates/${project.id}`}
          actionLabel="Volver a la plantilla"
        />
      )}
    </AppShell>
  );
}
