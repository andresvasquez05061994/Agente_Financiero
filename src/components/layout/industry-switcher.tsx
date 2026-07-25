"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { industrySeeds } from "@/data/seeds/industries";

export function IndustrySwitcher({ current }: { current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <select
      className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-1.5 text-[13px]"
      value={current}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("industry", e.target.value);
        router.push(`${pathname}?${params.toString()}`);
      }}
    >
      {industrySeeds.map((s) => (
        <option key={s.industry} value={s.industry}>
          {s.industryLabel}
        </option>
      ))}
    </select>
  );
}
