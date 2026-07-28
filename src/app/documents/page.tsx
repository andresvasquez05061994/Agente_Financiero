"use client";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";

export default function DocumentsPage() {
  return (
    <AppShell title="Documentos">
      <EmptyState
        title="Sin documentos"
        actionHref="/solutions/new"
        actionLabel="Proyectos"
      />
    </AppShell>
  );
}
