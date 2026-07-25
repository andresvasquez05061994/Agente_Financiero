/**
 * Seed Prisma — requiere DATABASE_URL PostgreSQL activo.
 * Mientras tanto, la UI usa `src/data/seeds/industries.ts` (mismo contenido de dominio).
 */
import { PrismaClient, IndustryCode, ScenarioKind } from "@prisma/client";
import { industrySeeds } from "../src/data/seeds/industries";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "admin@meridian.local" },
    update: {},
    create: {
      email: "admin@meridian.local",
      name: "Admin Meridian",
      role: "admin",
    },
  });

  for (const seed of industrySeeds) {
    const industryCode = seed.industry as IndustryCode;

    const client = await prisma.client.create({
      data: {
        name: seed.clientName,
        industryCode,
        segment: seed.segment,
      },
    });

    const opportunity = await prisma.opportunity.create({
      data: {
        clientId: client.id,
        name: seed.opportunityName,
        owner: "Financial Engineer",
      },
    });

    const template = await prisma.industryTemplate.create({
      data: {
        code: seed.templateCode,
        name: seed.templateName,
        industryCode,
        useCase: seed.useCase,
        segment: seed.segment,
        status: "active",
        version: 1,
        authorId: admin.id,
        changeReason: "Seed inicial Fase 2",
        tags: [seed.industry, "master", "seed"],
        sections: {
          create: [
            {
              kind: "cost_catalog",
              title: "Catálogo de costos",
              sortOrder: 1,
              payload: seed.costLines,
            },
            {
              kind: "drivers",
              title: "Drivers",
              sortOrder: 2,
              payload: seed.drivers,
            },
            {
              kind: "categories",
              title: "Categorías",
              sortOrder: 3,
              payload: seed.categories,
            },
          ],
        },
      },
    });

    const model = await prisma.costModel.create({
      data: {
        name: `${seed.clientName} · modelo base`,
        templateId: template.id,
        clientId: client.id,
        opportunityId: opportunity.id,
        industryCode,
        expectedVolume: seed.pricing.expectedVolume,
        contractMonths: seed.pricing.contractMonths ?? 12,
        status: "active",
        components: {
          create: seed.costLines.map((line, idx) => ({
            category: line.category,
            subcategory: line.subcategory,
            label: line.label,
            amount: line.amount,
            behavior: line.behavior,
            nature: line.nature,
            timing: line.timing,
            frequency: line.frequency,
            unit: line.unit,
            driverCode: line.driverId,
            driverQuantity: line.driverQuantity,
            ratePerDriver: line.ratePerDriver,
            fixedPortion: line.fixedPortion,
            variablePortion: line.variablePortion,
            stepSize: line.stepSize,
            stepCost: line.stepCost,
            notes: line.notes,
            sortOrder: idx,
            tags: [],
          })),
        },
        pricingRules: {
          create: {
            method: seed.pricing.method,
            markup: seed.pricing.markup,
            targetMargin: seed.pricing.targetMargin,
            fixedFee: seed.pricing.fixedFee,
            variableRate: seed.pricing.variableRate,
            volumeTiers: seed.pricing.volumeTiers ?? undefined,
            slaUplift: seed.pricing.slaUplift ?? 0,
            complexityUplift: seed.pricing.complexityUplift ?? 0,
            riskUplift: seed.pricing.riskUplift ?? 0,
            marginFloor: seed.pricing.marginFloor,
            discountCeiling: seed.pricing.discountCeiling,
            roundingRule: seed.pricing.roundingRule,
          },
        },
        discountRules: {
          create: seed.pricing.discounts.map((d, idx) => ({
            label: d.label,
            type: d.type,
            value: d.value,
            mode: d.mode,
            requiresApproval: d.requiresApproval ?? false,
            sortOrder: idx,
          })),
        },
        scenarios: {
          create: seed.scenarios.map((s) => ({
            kind: s.kind as ScenarioKind,
            name: s.name,
            deltas: s.deltas,
          })),
        },
        assumptionSets: {
          create: {
            name: seed.assumptions.name,
            isActive: seed.assumptions.isActive,
            items: {
              create: seed.assumptions.items.map((a) => ({
                code: a.code,
                label: a.label,
                value: a.value,
                unit: a.unit,
                source: a.source,
                owner: a.owner,
                isCritical: a.isCritical ?? false,
              })),
            },
          },
        },
      },
    });

    const version = await prisma.modelVersion.create({
      data: {
        costModelId: model.id,
        version: 1,
        status: "active",
        changeReason: "Versión seed",
        snapshot: {
          templateCode: seed.templateCode,
          pricing: seed.pricing,
          drivers: seed.drivers,
        },
      },
    });

    await prisma.commercialTable.create({
      data: {
        costModelId: model.id,
        modelVersionId: version.id,
        kind: "investment_summary",
        title: seed.commercialTableTitle,
        headers: ["Concepto", "Valor"],
        rows: [{ cells: ["Cliente", seed.clientName] }],
        footnotes: [`Versión ${seed.templateCode}-v1`],
      },
    });

    await prisma.commercialDocument.create({
      data: {
        name: `Export_${seed.templateCode}_v1.xlsx`,
        kind: "export",
        storageKey: `seeds/${seed.templateCode}/export-v1.xlsx`,
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        tags: ["export", "seed"],
        industryCode,
        clientId: client.id,
        opportunityId: opportunity.id,
        templateId: template.id,
        costModelId: model.id,
        modelVersionId: version.id,
        frozen: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "seed.create",
        entityType: "CostModel",
        entityId: model.id,
        after: { industry: seed.industry, template: seed.templateCode },
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Seed Prisma completado.");
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
