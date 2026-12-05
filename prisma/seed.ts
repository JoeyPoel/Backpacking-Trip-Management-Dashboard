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
import { seedGear } from "./seeds/gear";

const prisma = new PrismaClient();

/**
 * Orchestrates idempotent seeding of the flagship Southeast Asia 2027 Solo Trip.
 */
async function main(): Promise<void> {
  console.log("Seeding Southeast Asia 2027 Command Center...");

  const existingActive = await prisma.trip.findFirst({ where: { isActive: true } });

  const seaTrip = await prisma.trip.upsert({
    where: { slug: "sea-2027-solo" },
    create: {
      slug: "sea-2027-solo",
      title: "Southeast Asia 2027 Solo",
      subtitle: "Thailand · Malaysia · Singapore · Indonesia (Jul 5 – Sep 22, 2027)",
      regionLabel: "Southeast Asia",
      coverImage: "/images/destinations/komodo-rinjani.png",
      homeCurrency: "EUR",
      isActive: !existingActive,
      isSeeded: true,
      notes: "Flagship 77-night (80d) / 73-night (76d) feasibility-audited solo backpacking expedition.",
    },
    update: {
      title: "Southeast Asia 2027 Solo",
      subtitle: "Thailand · Malaysia · Singapore · Indonesia (Jul 5 – Sep 22, 2027)",
      regionLabel: "Southeast Asia",
      coverImage: "/images/destinations/komodo-rinjani.png",
      isSeeded: true,
    },
  });

  const tripId = seaTrip.id;

  await seedPlans(prisma, tripId);
  const stageIds = await seedStages(prisma, tripId);
  const stopIds = await seedStops(prisma, tripId, stageIds);
  const flightIds = await seedFlights(prisma, tripId);
  await seedTransit(prisma, tripId);
  await seedDays(prisma, tripId, stopIds);
  await seedTodos(prisma, tripId, stopIds, flightIds);
  await seedLinks(prisma, tripId, stageIds);
  await seedRisks(prisma, tripId, stageIds);
  await seedBudget(prisma, tripId, stopIds, flightIds);
  await seedNotes(prisma, tripId);
  await seedGear(prisma, tripId);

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
