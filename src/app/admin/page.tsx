import { AppShell } from "@/components/layout/app-shell";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";

const roles = [
  {
    role: "Admin",
    perms: "Plantillas, modelos, usuarios, taxonomías, auditoría",
  },
  {
    role: "Financial Engineer",
    perms: "Crear/editar plantillas y modelos, escenarios, exports",
  },
  {
    role: "Sales / Commercial",
    perms: "Descuentos dentro de techo, tablas comerciales, documentos",
  },
  {
    role: "Viewer / Executive",
    perms: "Lectura de KPIs, escenarios, tablas y aprobaciones",
  },
];

export default function AdminPage() {
  return (
    <AppShell
      title="Administración"
      subtitle="Gobernanza de la plataforma. Sin catálogos financieros inventados."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Roles y permisos">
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
        <Panel title="Reglas de integridad">
          <ul className="space-y-3 text-[13px]">
            <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <span>Datos financieros precargados</span>
              <StatusBadge tone="danger">Prohibido</StatusBadge>
            </li>
            <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <span>IA solo propone estructura</span>
              <StatusBadge tone="success">Activo</StatusBadge>
            </li>
            <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
              <span>Pricing sin parámetros del usuario</span>
              <StatusBadge tone="danger">Bloqueado</StatusBadge>
            </li>
            <li className="flex items-center justify-between">
              <span>Tablas comerciales sin versión completa</span>
              <StatusBadge tone="danger">Bloqueado</StatusBadge>
            </li>
          </ul>
        </Panel>
      </div>
    </AppShell>
  );
}
