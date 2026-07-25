import { getSeedByIndustry, industrySeeds } from "@/data/seeds/industries";
import type { IndustryCode } from "@/domain/types";

const valid: IndustryCode[] = [
  "technology",
  "logistics",
  "auto_insurance_us",
];

export function resolveIndustry(
  value?: string | string[] | null,
): IndustryCode {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw && valid.includes(raw as IndustryCode)) {
    return raw as IndustryCode;
  }
  return industrySeeds[0].industry;
}

export function resolveCase(industry?: string | string[] | null) {
  return getSeedByIndustry(resolveIndustry(industry));
}
