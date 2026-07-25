"use client";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";

export default function ApprovalsPage() {
  return (
    <AppShell
      title="Aprobaciones"
      subtitle="Solo aparecerán excepciones reales de tus modelos (margen bajo piso o descuentos fuera de política)."
    >
      <EmptyState
        title="Sin solicitudes"
        description="Cuando un pricing de tu proyecto rompa tus umbrales, la excepción se listará aquí. No hay cola inventada."
        actionHref="/pricing"
        actionLabel="Ir a pricing"
      />
    </AppShell>
  );
}
