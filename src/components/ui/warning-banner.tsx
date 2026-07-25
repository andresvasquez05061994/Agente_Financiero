export function WarningBanner({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--color-warning)_35%,var(--color-border))] bg-[var(--color-warning-bg)] px-4 py-3">
      <div className="text-[12px] font-semibold text-[var(--color-warning)]">
        Alertas de consistencia / margen
      </div>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12px] text-[var(--color-ink-secondary)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
