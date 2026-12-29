import assert from "node:assert/strict";
import { FlightScope, PrismaClient } from "@prisma/client";
import { computeGearTelemetry } from "../src/lib/gear";
import { buildIcsCalendar } from "../src/lib/ics";
import { getCalendarEvents } from "../src/server/services/calendar";

const prisma = new PrismaClient();

/**
 * Deterministic verification script validating the 6-country SEA 2027 Solo Master Trip
 * (100n Full Loop / 94n Core, €7,500 budget, 308 KML map features, weather, wishlist, gear, .ics).
 */
async function main(): Promise<void> {
  const seaTrip = await prisma.trip.findUnique({ where: { slug: "sea-2027-solo" } });
  assert.ok(seaTrip, "Missing sea-2027-solo Trip");

  const plans = await prisma.tripPlan.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(plans.length, 2, `Expected 2 TripPlans, got ${plans.length}`);
  const fullPlan = plans.find((p) => p.slug === "full-100n");
  const corePlan = plans.find((p) => p.slug === "core-94n");
  assert.ok(fullPlan, "Missing full-100n plan");
  assert.ok(corePlan, "Missing core-94n plan");
  assert.equal(fullPlan.totalNights, 100);
  assert.equal(corePlan.totalNights, 94);
  assert.equal(fullPlan.baseBudgetEur, 7800);
  assert.equal(corePlan.baseBudgetEur, 7500);

  const stages = await prisma.countryStage.findMany({
    where: { tripId: seaTrip.id },
    include: { stops: true },
    orderBy: { orderIndex: "asc" },
  });
  assert.equal(stages.length, 7, `Expected 7 CountryStages (6 countries), got ${stages.length}`);

  const stageNightTotal = stages.reduce((acc, s) => acc + s.nights, 0);
  assert.equal(stageNightTotal, 100, `Expected 100 full-loop stage nights, got ${stageNightTotal}`);

  const stops = await prisma.itineraryStop.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(stops.length, 39, `Expected 39 stops, got ${stops.length}`);
  const sum100 = stops.reduce((acc, s) => acc + s.nights, 0);
  const sum94 = stops.reduce((acc, s) => acc + s.nights73, 0);
  assert.equal(sum100, 100, `Expected 100 full-loop stop nights, got ${sum100}`);
  assert.equal(sum94, 94, `Expected 94 core stop nights, got ${sum94}`);

  const days = await prisma.itineraryDay.findMany({
    where: { tripId: seaTrip.id },
    orderBy: { dayNumber: "asc" },
  });
  assert.equal(days.length, 102, `Expected 102 calendar days (Jul 5 -> Oct 14), got ${days.length}`);
  assert.equal(days[0]?.date, "2027-07-05");
  assert.equal(days[days.length - 1]?.date, "2027-10-14");

  const flights = await prisma.flight.findMany({ where: { tripId: seaTrip.id } });
  const icCount = flights.filter((f) => f.scope === FlightScope.INTERCONTINENTAL_OPTION).length;
  const regCount = flights.filter((f) => f.scope === FlightScope.REGIONAL_CORE).length;
  const bypassCount = flights.filter((f) => f.scope === FlightScope.BYPASS_OPTION).length;
  assert.equal(icCount, 2, `Expected 2 intercontinental flights, got ${icCount}`);
  assert.equal(regCount, 4, `Expected 4 regional core flights, got ${regCount}`);
  assert.equal(bypassCount, 2, `Expected 2 bypass options, got ${bypassCount}`);
  const f1 = flights.find((f) => f.slug === "ic-flight-1-ams-bkk");
  assert.equal(f1?.bookingStatus, "BOOKED");
  assert.equal(f1?.bookedPriceEur, 630);

  const budgetItems = await prisma.budgetItem.findMany({
    where: { tripId: seaTrip.id, isUserCreated: false },
  });
  const totalBudgetEur = budgetItems.reduce((acc, item) => acc + item.plannedEur, 0);
  assert.ok(Math.abs(totalBudgetEur - 7500) <= 0.05, `Expected €7,500 budget, got €${totalBudgetEur}`);
  const paidEur = budgetItems.reduce((acc, item) => acc + (item.isPaid ? (item.actualPaidEur ?? 0) : 0), 0);
  assert.equal(paidEur, 630, `Expected €630 paid, got €${paidEur}`);

  const mapPins = await prisma.mapPin.findMany({ where: { tripId: seaTrip.id } });
  const routeLegs = await prisma.mapRouteLeg.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(mapPins.length, 275, `Expected 275 KML pins, got ${mapPins.length}`);
  assert.equal(routeLegs.length, 33, `Expected 33 KML route legs, got ${routeLegs.length}`);
  const offRouteCount = mapPins.filter((p) => p.layer === "OFF_ROUTE_DETOURS").length;
  assert.equal(offRouteCount, 59, `Expected 59 off-route detours, got ${offRouteCount}`);

  const weatherCount = await prisma.weatherSegment.count({ where: { tripId: seaTrip.id } });
  const wishlistCount = await prisma.wishlistItem.count({ where: { tripId: seaTrip.id } });
  const flexCount = await prisma.flexDayAllocation.count({ where: { tripId: seaTrip.id } });
  assert.equal(weatherCount, 13, `Expected 13 weather segments, got ${weatherCount}`);
  assert.equal(wishlistCount, 18, `Expected 18 wishlist items, got ${wishlistCount}`);
  assert.equal(flexCount, 8, `Expected 8 flex day allocations, got ${flexCount}`);

  const gearItems = await prisma.gearItem.findMany({ where: { tripId: seaTrip.id } });
  const gearExclusions = await prisma.gearExclusion.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(gearItems.length, 29, `Expected 29 GearItems, got ${gearItems.length}`);
  assert.equal(gearExclusions.length, 5, `Expected 5 GearExclusions, got ${gearExclusions.length}`);
  const tel = computeGearTelemetry(gearItems, { pricingTier: "BUDGET" });
  assert.ok(tel.inBagVolumeLiters >= 24 && tel.inBagVolumeLiters <= 35, `Vol ${tel.inBagVolumeLiters} out of 24..35 L`);
  assert.ok(tel.inBagWeightGrams >= 6000 && tel.inBagWeightGrams <= 8200, `Wt ${tel.inBagWeightGrams} out of 6000..8200 g`);
  const airalo = gearItems.find((g) => g.slug === "gear-airalo-esim");
  assert.equal(airalo?.includedInMainBudget, true);

  const calendarEvents = await getCalendarEvents({ scope: "full" });
  const icsOutput = buildIcsCalendar(calendarEvents, "SEA 2027 Integrity Check");
  assert.ok(icsOutput.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(icsOutput.endsWith("END:VCALENDAR\r\n"));

  console.log("Full 6-Country SEA 2027 Integrity Verified:");
  console.log(`- Plans: ${plans.length} (100n €${fullPlan.baseBudgetEur} & 94n €${corePlan.baseBudgetEur})`);
  console.log(`- Stages: ${stages.length} (6 countries, ${stageNightTotal}n) | Stops: ${stops.length} (${sum100}n / ${sum94}n)`);
  console.log(`- Days: ${days.length} (${days[0]?.date} -> ${days[days.length - 1]?.date})`);
  console.log(`- Flights: ${icCount} IC + ${regCount} Regional + ${bypassCount} Bypass (F1 PAID €${paidEur})`);
  console.log(`- Budget: €${totalBudgetEur.toFixed(2)} (€${paidEur} paid, €${totalBudgetEur - paidEur} cash needed)`);
  console.log(`- KML Map: ${mapPins.length} pins (${offRouteCount} detours) + ${routeLegs.length} routes = ${mapPins.length + routeLegs.length}`);
  console.log(`- Weather: ${weatherCount} | Wishlist: ${wishlistCount} | Flex Options: ${flexCount}`);
  console.log(`- Gear: ${gearItems.length} items (${tel.inBagVolumeLiters} L / 40 L, ${tel.inBagWeightKg} kg) + ${gearExclusions.length} exclusions`);
  console.log(`- .ics Events: ${calendarEvents.length}`);
}

main()
  .catch((error: unknown) => {
    console.error("Verification failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
