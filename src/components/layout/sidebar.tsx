"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Library,
  Sparkles,
  Calculator,
  BadgeDollarSign,
  GitCompareArrows,
  Table2,
  FolderOpen,
  ShieldCheck,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/dashboard", label: "Workspace", icon: LayoutDashboard },
  { href: "/solutions/new", label: "Nuevo proyecto", icon: Sparkles },
  { href: "/templates", label: "Plantillas", icon: Library },
  { href: "/costing", label: "Costing", icon: Calculator },
  { href: "/pricing", label: "Pricing", icon: BadgeDollarSign },
  { href: "/scenarios", label: "Escenarios", icon: GitCompareArrows },
  { href: "/commercial-tables", label: "Tablas comerciales", icon: Table2 },
  { href: "/documents", label: "Documentos", icon: FolderOpen },
  { href: "/approvals", label: "Aprobaciones", icon: ShieldCheck },
  { href: "/admin", label: "Administración", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-[240px] shrink-0 flex-col bg-[var(--color-sidebar)] text-[var(--color-sidebar-text)]">
      <div className="border-b border-white/10 px-5 py-6">
        <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--color-sidebar-muted)]">
          Financial systems
        </div>
        <div className="mt-1 text-[1.35rem] font-semibold tracking-[-0.02em] text-white">
          Meridian
        </div>
        <p className="mt-1 text-[12px] leading-snug text-[var(--color-sidebar-muted)]">
          Consultoría · tus datos · tu pricing
        </p>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-4">
        {nav.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-[13px] transition-colors",
                active
                  ? "bg-[var(--color-sidebar-active)] text-white"
                  : "text-[var(--color-sidebar-text)] hover:bg-white/5",
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 py-4 text-[11px] text-[var(--color-sidebar-muted)]">
        <div className="font-medium text-[var(--color-sidebar-text)]">
          Ingeniero financiero
        </div>
        <div className="mt-0.5">Workspace consultivo · v0.1</div>
      </div>
    </aside>
  );
}
