"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import {
  deleteProject,
  listProjects,
  setActiveProjectId,
} from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";
import {
  validateProjectForCosting,
  validateProjectForPricing,
} from "@/domain/project/types";

export default function ProjectsPage() {
  const [items, setItems] = useState<UserProject[]>([]);

  function refresh() {
    setItems(listProjects());
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <AppShell
      title="Proyectos"
      actions={
        <Link href="/solutions/new">
          <Button>Nuevo</Button>
        </Link>
      }
    >
      {!items.length ? (
        <EmptyState
          title="Sin proyectos"
          actionHref="/solutions/new"
          actionLabel="Nuevo proyecto"
        />
      ) : (
        <Panel>
          <div className="overflow-auto">
            <table className="meridian-table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Cliente</th>
                  <th>Oportunidad</th>
                  <th>Industria</th>
                  <th>Costeo</th>
                  <th>Pricing</th>
                  <th>Actualizado</th>
                  <th className="sticky-action">Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const costing = validateProjectForCosting(item);
                  const pricing = validateProjectForPricing(item);
                  return (
                    <tr key={item.id}>
                      <td className="freeze-col font-medium">
                        {item.title || "Sin título"}
                      </td>
                      <td>{item.clientName || "—"}</td>
                      <td>{item.opportunityName || "—"}</td>
                      <td>{item.industry || "—"}</td>
                      <td className="text-[12px] text-[var(--color-ink-muted)]">
                        {costing.ok ? "OK" : "Pendiente"}
                      </td>
                      <td className="text-[12px] text-[var(--color-ink-muted)]">
                        {pricing.ok ? "OK" : "Pendiente"}
                      </td>
                      <td className="text-[12px] text-[var(--color-ink-muted)]">
                        {new Date(item.updatedAt).toLocaleString()}
                      </td>
                      <td className="sticky-action">
                        <div className="flex gap-3">
                          <Link
                            href={`/templates/${item.id}`}
                            className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
                            onClick={() => setActiveProjectId(item.id)}
                          >
                            Abrir
                          </Link>
                          <button
                            type="button"
                            className="text-[12px] text-[var(--color-danger)]"
                            onClick={() => {
                              const label = item.title.trim() || "este proyecto";
                              if (
                                typeof window !== "undefined" &&
                                !window.confirm(
                                  `¿Eliminar el proyecto «${label}»?`,
                                )
                              ) {
                                return;
                              }
                              deleteProject(item.id);
                              refresh();
                            }}
                          >
                            Eliminar
                          </button>
                        </div>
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
