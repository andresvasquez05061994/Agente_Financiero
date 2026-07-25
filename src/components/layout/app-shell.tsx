import { Sidebar } from "./sidebar";

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_88%,transparent)] px-8 py-4 backdrop-blur-md">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-[1.35rem] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-0.5 max-w-3xl text-[13px] text-[var(--color-ink-muted)]">
                  {subtitle}
                </p>
              ) : null}
            </div>
            {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
          </div>
        </header>
        <main className="flex-1 px-8 py-6">{children}</main>
      </div>
    </div>
  );
}
