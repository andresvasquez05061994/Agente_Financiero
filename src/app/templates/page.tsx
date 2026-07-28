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
      title="Plantillas"
      actions={
        <Link href="/solutions/new">
          <Button>Nueva</Button>
        </Link>
      }
    >
      {!items.length ? (
        <EmptyState
          title="Sin plantillas"
          description="Sin registros."
          actionHref="/solutions/new"
          actionLabel="Nueva plantilla"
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
                  <th>Conceptos</th>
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
                    <td className="text-[12px] text-[var(--color-ink-muted)]">
                      {item.sourceType === "url"
                        ? "URL"
                        : item.sourceType === "blank"
                          ? "Manual"
                          : "Prompt"}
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
