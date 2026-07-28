"use client";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/empty-state";

export default function ApprovalsPage() {
  return (
    <AppShell title="Aprobaciones">
      <EmptyState
        title="Sin solicitudes"
        actionHref="/pricing"
        actionLabel="Pricing"
      />
    </AppShell>
  );
}
