import { PrismaClient } from "@prisma/client";
import { seedPlans } from "./seeds/plans";
import { seedStages } from "./seeds/stages";
import { seedStops } from "./seeds/stops";
import { seedFlights } from "./seeds/flights";
import { seedTransit } from "./seeds/transit";
import { seedDays } from "./seeds/days";
import { seedTodos } from "./seeds/todos";
import { seedLinks } from "./seeds/links";
import { seedRisks } from "./seeds/risks";
import { seedBudget } from "./seeds/budget";
import { seedNotes } from "./seeds/notes";

const prisma = new PrismaClient();

/**
 * Orchestrates idempotent seeding of all Southeast Asia 2027 trip models.
 */
async function main(): Promise<void> {
  console.log("Seeding Southeast Asia 2027 Command Center...");

  await seedPlans(prisma);
  const stageIds = await seedStages(prisma);
  const stopIds = await seedStops(prisma, stageIds);
  const flightIds = await seedFlights(prisma);
  await seedTransit(prisma);
  await seedDays(prisma, stopIds);
  await seedTodos(prisma, stopIds, flightIds);
  await seedLinks(prisma, stageIds);
  await seedRisks(prisma, stageIds);
  await seedBudget(prisma, stopIds, flightIds);
  await seedNotes(prisma);

  console.log("Seed complete.");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
