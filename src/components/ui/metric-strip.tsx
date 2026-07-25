import { cn } from "@/lib/utils";

export interface MetricItem {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative" | "warning";
}

export function MetricStrip({ items }: { items: MetricItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-border)] md:grid-cols-4 xl:grid-cols-6">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-[var(--color-surface)] px-4 py-3"
        >
          <div className="text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)]">
            {item.label}
          </div>
          <div
            className={cn(
              "mt-1 text-[1.15rem] font-semibold tabular-nums tracking-[-0.02em]",
              item.tone === "positive" && "text-[var(--color-success)]",
              item.tone === "negative" && "text-[var(--color-danger)]",
              item.tone === "warning" && "text-[var(--color-warning)]",
            )}
          >
            {item.value}
          </div>
          {item.hint ? (
            <div className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
              {item.hint}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
