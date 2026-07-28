import { AppShell } from "@/components/layout/app-shell";
import { Panel } from "@/components/ui/panel";

const roles = [
  { role: "Admin", perms: "Configuración, usuarios, auditoría" },
  { role: "Financial Engineer", perms: "Plantillas, modelos, escenarios, exports" },
  { role: "Sales / Commercial", perms: "Descuentos dentro de techo, tablas, documentos" },
  { role: "Viewer / Executive", perms: "Lectura de KPIs y aprobaciones" },
];

export default function AdminPage() {
  return (
    <AppShell title="Administración">
      <Panel title="Roles">
        <table className="meridian-table">
          <thead>
            <tr>
              <th>Rol</th>
              <th>Alcance</th>
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.role}>
                <td className="freeze-col font-medium">{r.role}</td>
                <td className="text-[12px] text-[var(--color-ink-secondary)]">
                  {r.perms}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </AppShell>
  );
}
