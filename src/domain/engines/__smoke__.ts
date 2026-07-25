import { industrySeeds } from "@/data/seeds/industries";
import {
  buildExecutiveProfitability,
  buildInvestmentSummary,
  calculateCosting,
  calculatePricing,
  evaluateScenarios,
} from "./index";

for (const seed of industrySeeds) {
  const cost = calculateCosting(
    seed.costLines,
    seed.drivers,
    seed.pricing.expectedVolume,
    seed.pricing.contractMonths,
  );
  const pricing = calculatePricing(cost, seed.pricing);
  const { bundles, alerts } = evaluateScenarios(
    seed.costLines,
    seed.drivers,
    seed.pricing,
    seed.scenarios,
    seed.assumptions,
    seed.pricing.marginFloor,
  );
  const table = buildInvestmentSummary(
    `${seed.templateCode}-v1`,
    cost,
    pricing,
    seed.clientName,
  );
  const exec = buildExecutiveProfitability(`${seed.templateCode}-v1`, cost, pricing);

  console.log("\n===", seed.industryLabel, "===");
  console.log("Total cost:", cost.totalCost, "| Unit:", cost.unitCost);
  console.log("List/Net:", pricing.listPrice, pricing.netPrice);
  console.log("GM%:", pricing.grossMarginPct, "| Approval:", pricing.requiresApproval);
  console.log("Scenarios:", bundles.length, "| Alerts:", alerts.length);
  console.log("Tables:", table.title, "|", exec.title);
}

console.log("\nSmoke OK — motores de dominio operativos.");
