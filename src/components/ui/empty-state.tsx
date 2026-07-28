import Link from "next/link";
import { Button } from "./button";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-start justify-center border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-8 py-14">
      <h3 className="text-[1.05rem] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[var(--color-ink-muted)]">
          {description}
        </p>
      ) : null}
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="mt-5">
          <Button>{actionLabel}</Button>
        </Link>
      ) : null}
    </div>
  );
}
