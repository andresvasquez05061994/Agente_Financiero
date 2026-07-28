export function WarningBanner({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--color-warning)_35%,var(--color-border))] bg-[var(--color-warning-bg)] px-4 py-3">
      <ul className="list-disc space-y-0.5 pl-4 text-[12px] text-[var(--color-ink-secondary)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
