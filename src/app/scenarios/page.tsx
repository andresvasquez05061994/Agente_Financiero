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
      title="Escenarios"
      actions={<ProjectSwitcher onChange={setProject} />}
    >
      {!project ? (
        <EmptyState
          title="Sin proyecto"
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : (
        <EmptyState
          title="En desarrollo"
          actionHref={`/templates/${project.id}`}
          actionLabel="Plantilla"
        />
      )}
    </AppShell>
  );
}
