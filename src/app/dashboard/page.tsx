"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { listProjects, setActiveProjectId } from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";
import {
  validateProjectForCosting,
  validateProjectForPricing,
} from "@/domain/project/types";

export default function DashboardPage() {
  const [projects, setProjects] = useState<UserProject[]>([]);

  useEffect(() => {
    setProjects(listProjects());
  }, []);

  return (
    <AppShell
      title="Workspace"
      subtitle="Plataforma de consultoría: tú capturas los datos del proyecto, guardas la plantilla y generas pricing. Sin información inventada."
      actions={
        <Link href="/solutions/new">
          <Button>Nuevo proyecto</Button>
        </Link>
      }
    >
      {!projects.length ? (
        <EmptyState
          title="Sin proyectos todavía"
          description="Crea un proyecto en blanco o genera solo la estructura técnica desde un prompt/URL. Los montos, volúmenes y márgenes los ingresas tú."
          actionHref="/solutions/new"
          actionLabel="Crear proyecto"
        />
      ) : (
        <Panel
          title="Tus proyectos"
          description={`${projects.length} plantilla(s) guardada(s) en este navegador.`}
        >
          <div className="overflow-auto">
            <table className="meridian-table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Cliente</th>
                  <th>Industria</th>
                  <th>Recursos</th>
                  <th>Costing</th>
                  <th>Pricing</th>
                  <th>Actualizado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => {
                  const costing = validateProjectForCosting(p);
                  const pricing = validateProjectForPricing(p);
                  return (
                    <tr key={p.id}>
                      <td className="freeze-col font-medium">
                        {p.title || "Sin título"}
                      </td>
                      <td>{p.clientName || "—"}</td>
                      <td>{p.industry || "—"}</td>
                      <td className="numeric">{p.resources.length}</td>
                      <td>
                        <StatusBadge tone={costing.ok ? "success" : "warning"}>
                          {costing.ok ? "Listo" : "Incompleto"}
                        </StatusBadge>
                      </td>
                      <td>
                        <StatusBadge tone={pricing.ok ? "success" : "warning"}>
                          {pricing.ok ? "Listo" : "Incompleto"}
                        </StatusBadge>
                      </td>
                      <td className="text-[12px] text-[var(--color-ink-muted)]">
                        {new Date(p.updatedAt).toLocaleString()}
                      </td>
                      <td>
                        <Link
                          href={`/templates/${p.id}`}
                          className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
                          onClick={() => setActiveProjectId(p.id)}
                        >
                          Abrir
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </AppShell>
  );
}
