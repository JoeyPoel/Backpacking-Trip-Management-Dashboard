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
import { seedWeather } from "./seeds/weather";
import { seedMapFromKml } from "./seeds/map";
import { seedWishlistAndFlex } from "./seeds/wishlist";

const prisma = new PrismaClient();

/**
 * Orchestrates idempotent seeding of the updated 6-country Southeast Asia 2027 Solo Master Trip
 * (94n Core / 100n w/ Overland Flores, Mon Jul 5 – Thu Oct 14, 2027, 308 KML map features).
 * Cleans obsolete seeded child rows on `sea-2027-solo` while preserving user-created records
 * and leaving all other saved tours untouched.
 */
async function main(): Promise<void> {
  console.log("Seeding Southeast Asia 2027 — 6-Country Solo Master Trip...");

  const existingActive = await prisma.trip.findFirst({ where: { isActive: true } });

  const seaTrip = await prisma.trip.upsert({
    where: { slug: "sea-2027-solo" },
    create: {
      slug: "sea-2027-solo",
      title: "Southeast Asia 2027 Solo",
      subtitle: "Thailand · Singapore · Indonesia · Cambodia · Vietnam · Laos (Jul 5 – Oct 14, 2027)",
      regionLabel: "6 Countries · SEA",
      coverImage: "/images/destinations/komodo-rinjani.png",
      homeCurrency: "EUR",
      isActive: !existingActive,
      isSeeded: true,
      notes: "94n Core (€7,500 Sweet Spot / €6,870 cash needed) / 100n Full Loop w/ Overland Flores (+€300).",
    },
    update: {
      title: "Southeast Asia 2027 Solo",
      subtitle: "Thailand · Singapore · Indonesia · Cambodia · Vietnam · Laos (Jul 5 – Oct 14, 2027)",
      regionLabel: "6 Countries · SEA",
      coverImage: "/images/destinations/komodo-rinjani.png",
      isSeeded: true,
      notes: "94n Core (€7,500 Sweet Spot / €6,870 cash needed) / 100n Full Loop w/ Overland Flores (+€300).",
    },
  });

  const tripId = seaTrip.id;

  // Clear obsolete seeded records from the prior 4-country 77n/73n plan on `sea-2027-solo`
  await prisma.tripPlan.deleteMany({ where: { tripId, slug: { in: ["master-77n", "alt-73n"] } } });
  await prisma.itineraryDay.deleteMany({ where: { tripId } });
  await prisma.todoTask.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.bookingLink.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.riskAndPlanB.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.budgetItem.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.budgetScenarioToggle.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.transitLeg.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.flight.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.tripNote.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.gearExclusion.deleteMany({ where: { tripId } });
  await prisma.weatherSegment.deleteMany({ where: { tripId } });
  await prisma.itineraryStop.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.countryStage.deleteMany({ where: { tripId, isUserCreated: false } });

  await seedPlans(prisma, tripId);
  const stageIds = await seedStages(prisma, tripId);
  const stopIds = await seedStops(prisma, tripId, stageIds);
  const flightIds = await seedFlights(prisma, tripId);
  await seedTransit(prisma, tripId);
  const dayCount = await seedDays(prisma, tripId, stopIds);
  await seedTodos(prisma, tripId, stopIds, flightIds);
  await seedLinks(prisma, tripId, stageIds);
  await seedRisks(prisma, tripId, stageIds);
  await seedBudget(prisma, tripId, stopIds, flightIds);
  await seedNotes(prisma, tripId);
  await seedGear(prisma, tripId);
  await seedWeather(prisma, tripId);
  const mapCounts = await seedMapFromKml(prisma, tripId);
  await seedWishlistAndFlex(prisma, tripId);

  console.log(`Seed complete: ${dayCount} days, ${mapCounts.pins} map pins, ${mapCounts.routes} route legs.`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
