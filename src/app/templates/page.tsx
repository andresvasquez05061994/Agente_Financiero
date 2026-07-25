"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  deleteProject,
  listProjects,
  setActiveProjectId,
} from "@/domain/project/storage";
import type { UserProject } from "@/domain/project/types";

export default function TemplatesPage() {
  const [items, setItems] = useState<UserProject[]>([]);

  function refresh() {
    setItems(listProjects());
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <AppShell
      title="Plantillas guardadas"
      subtitle="Tus plantillas de proyecto. Duplica editando y guardando; exporta a Excel cuando quieras."
      actions={
        <Link href="/solutions/new">
          <Button>Nueva plantilla</Button>
        </Link>
      }
    >
      {!items.length ? (
        <EmptyState
          title="No hay plantillas"
          description="Crea una en blanco o genera estructura desde prompt/URL. Los datos financieros los capturas tú."
          actionHref="/solutions/new"
          actionLabel="Crear plantilla"
        />
      ) : (
        <Panel>
          <div className="overflow-auto">
            <table className="meridian-table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Cliente</th>
                  <th>Industria</th>
                  <th>Origen</th>
                  <th>Recursos</th>
                  <th>Actualizado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="freeze-col font-medium">
                      {item.title || "Sin título"}
                    </td>
                    <td>{item.clientName || "—"}</td>
                    <td>{item.industry || "—"}</td>
                    <td>
                      <StatusBadge>
                        {item.sourceType === "url"
                          ? "URL"
                          : item.sourceType === "blank"
                            ? "Manual"
                            : "Prompt"}
                      </StatusBadge>
                    </td>
                    <td className="numeric">{item.resources.length}</td>
                    <td className="text-[12px] text-[var(--color-ink-muted)]">
                      {new Date(item.updatedAt).toLocaleString()}
                    </td>
                    <td>
                      <div className="flex gap-3">
                        <Link
                          href={`/templates/${item.id}`}
                          className="text-[12px] text-[var(--color-accent)] underline-offset-2 hover:underline"
                          onClick={() => setActiveProjectId(item.id)}
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="text-[12px] text-[var(--color-danger)]"
                          onClick={() => {
                            deleteProject(item.id);
                            refresh();
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </AppShell>
  );
}
