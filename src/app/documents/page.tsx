"use client";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";

export default function DocumentsPage() {
  return (
    <AppShell
      title="Repositorio documental"
      subtitle="Aquí se guardarán los documentos que tú adjuntas a cada proyecto. Vacío hasta que cargues archivos."
    >
      <EmptyState
        title="Sin documentos"
        description="No se muestran archivos de ejemplo. Adjunta propuestas, SOWs y exports cuando existan en tu proceso."
        actionHref="/solutions/new"
        actionLabel="Ir a proyectos"
      />
    </AppShell>
  );
}
