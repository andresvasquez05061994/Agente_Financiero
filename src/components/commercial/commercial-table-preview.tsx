"use client";

import { useState } from "react";
import type { CommercialTableModel } from "@/domain/engines/commercial-tables";
import { copyTableToClipboard } from "@/domain/engines/commercial-tables";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export function CommercialTablePreview({
  table,
}: {
  table: CommercialTableModel;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    await copyTableToClipboard(table);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <Panel
      title={table.title}
      actions={
        <Button variant="secondary" onClick={onCopy}>
          {copied ? "Copiado" : "Copiar"}
        </Button>
      }
    >
      <div className="overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)]">
        <table className="meridian-table">
          <thead>
            <tr>
              {table.headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, idx) => (
              <tr key={idx}>
                {row.cells.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={cIdx > 0 ? "numeric" : "freeze-col"}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
