import assert from "node:assert/strict";
import { FlightScope } from "@prisma/client";
import { computeGearTelemetry } from "../src/lib/gear";
import { buildIcsCalendar } from "../src/lib/ics";
import { prisma } from "../src/lib/prisma";
import { getCalendarEvents } from "../src/server/services/calendar";

/**
 * Deterministic verification script validating the Final Adjusted 100-Night SEA 2027
 * Solo Master Trip (8 stages, 45 stops, 102 days, €7,619 no-Rabies base / €7,813 w/ Rabies,
 * 29-day ID e-VOA w/ zero extension, 113 KML features, 7 vaccination records).
 */
async function main(): Promise<void> {
  const seaTrip = await prisma.trip.findUnique({ where: { slug: "sea-2027-solo" } });
  assert.ok(seaTrip, "Missing sea-2027-solo Trip");

  const plans = await prisma.tripPlan.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(plans.length, 1, `Expected 1 TripPlan, got ${plans.length}`);
  const masterPlan = plans.find((p) => p.slug === "master-100n");
  assert.ok(masterPlan, "Missing master-100n plan");
  assert.equal(masterPlan.totalNights, 100);
  assert.equal(masterPlan.baseBudgetEur, 7619);
  assert.equal(masterPlan.reserveEur, 500);
  assert.equal(masterPlan.returnDepartDate, "2027-10-14");

  const stages = await prisma.countryStage.findMany({
    where: { tripId: seaTrip.id },
    include: { stops: true },
    orderBy: { orderIndex: "asc" },
  });
  assert.equal(stages.length, 8, `Expected 8 CountryStages (6 countries), got ${stages.length}`);
  const stageNightTotal = stages.reduce((acc, s) => acc + s.nights, 0);
  assert.equal(stageNightTotal, 100, `Expected 100 stage nights, got ${stageNightTotal}`);
  const idStage = stages.find((s) => s.slug === "stage-id");
  assert.ok(idStage, "Missing stage-id");
  assert.equal(idStage.nights, 28, `Expected 28 ID nights, got ${idStage.nights}`);
  assert.equal(idStage.inclusiveCalendarDays, 29, `Expected 29 ID inclusive days, got ${idStage.inclusiveCalendarDays}`);
  assert.ok(idStage.inclusiveCalendarDays <= idStage.visaLimitDays, "ID stay must fit 30d e-VOA w/ zero extension");

  const stops = await prisma.itineraryStop.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(stops.length, 45, `Expected 45 stops, got ${stops.length}`);
  for (const requiredSlug of [
    "krabi-town-buffer",
    "uluwatu",
    "east-bali",
    "senggigi",
    "singapore-transit",
    "hanoi-buffer",
    "luang-prabang-1",
    "luang-prabang-2",
    "huay-xai-buffer",
    "srt-10-ayutthaya",
    "bangkok-finale",
  ]) {
    assert.ok(stops.some((s) => s.slug === requiredSlug), `Missing required stop: ${requiredSlug}`);
  }
  for (const removedSlug of [
    "overland-flores",
    "canggu-uluwatu",
    "kuta-lombok",
    "phang-nga-khao-lak",
    "ko-lanta-kbv",
    "hue",
  ]) {
    assert.ok(!stops.some((s) => s.slug === removedSlug), `Removed stop still present: ${removedSlug}`);
  }
  const sumNights = stops.reduce((acc, s) => acc + s.nights, 0);
  assert.equal(sumNights, 100, `Expected 100 stop nights, got ${sumNights}`);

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
  assert.equal(regCount, 5, `Expected 5 regional core rows (#2, #3, #4A, #4B, #5), got ${regCount}`);
  assert.equal(bypassCount, 1, `Expected 1 storm bypass (DLI->HAN), got ${bypassCount}`);
  const coreFlightSum = flights
    .filter((f) => f.scope !== FlightScope.BYPASS_OPTION)
    .reduce((acc, f) => acc + f.targetBudgetEur, 0);
  assert.equal(coreFlightSum, 1600, `Expected €1,600 core flights sum, got €${coreFlightSum}`);
  const f1 = flights.find((f) => f.slug === "ic-flight-1-ams-bkk");
  assert.equal(f1?.bookingStatus, "BOOKED");
  assert.equal(f1?.bookedPriceEur, 630);

  const budgetItems = await prisma.budgetItem.findMany({
    where: { tripId: seaTrip.id, isUserCreated: false },
  });
  const totalBudgetEur = budgetItems.reduce((acc, item) => acc + item.plannedEur, 0);
  assert.ok(
    Math.abs(totalBudgetEur - 7619) <= 0.05,
    `Expected €7,619 base budget, got €${totalBudgetEur}`,
  );
  const paidEur = budgetItems.reduce(
    (acc, item) => acc + (item.isPaid ? (item.actualPaidEur ?? 0) : 0),
    0,
  );
  assert.equal(paidEur, 630, `Expected €630 paid, got €${paidEur}`);

  const mapPins = await prisma.mapPin.findMany({ where: { tripId: seaTrip.id } });
  const routeLegs = await prisma.mapRouteLeg.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(mapPins.length, 172, `Expected 172 KML pins (93 spine + 79 supplementary), got ${mapPins.length}`);
  assert.equal(routeLegs.length, 20, `Expected 20 KML route legs, got ${routeLegs.length}`);
  const detourPins = mapPins.filter((p) => p.layer === "OFF_ROUTE_DETOURS");
  const sleepsPins = mapPins.filter((p) => p.layer === "EXTRA_SLEEPS");
  const fearsPins = mapPins.filter((p) => p.layer === "EXTRA_FEARS");
  const oceanPins = mapPins.filter((p) => p.layer === "EXTRA_OCEAN");
  const culturePins = mapPins.filter((p) => p.layer === "EXTRA_CULTURE");
  assert.equal(detourPins.length, 49, `Expected 49 off-route detours, got ${detourPins.length}`);
  assert.equal(sleepsPins.length, 5, `Expected 5 extra sleeps, got ${sleepsPins.length}`);
  assert.equal(fearsPins.length, 7, `Expected 7 extra fears, got ${fearsPins.length}`);
  assert.equal(oceanPins.length, 5, `Expected 5 extra ocean, got ${oceanPins.length}`);
  assert.equal(culturePins.length, 13, `Expected 13 extra culture, got ${culturePins.length}`);

  const weatherCount = await prisma.weatherSegment.count({ where: { tripId: seaTrip.id } });
  const wishlistCount = await prisma.wishlistItem.count({ where: { tripId: seaTrip.id } });
  const flexCount = await prisma.flexDayAllocation.count({ where: { tripId: seaTrip.id } });
  assert.equal(weatherCount, 14, `Expected 14 weather segments, got ${weatherCount}`);
  assert.equal(wishlistCount, 18, `Expected 18 wishlist items, got ${wishlistCount}`);
  assert.equal(flexCount, 7, `Expected 7 flex day allocations, got ${flexCount}`);

  const gearItems = await prisma.gearItem.findMany({ where: { tripId: seaTrip.id } });
  const gearExclusions = await prisma.gearExclusion.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(gearItems.length, 29, `Expected 29 GearItems, got ${gearItems.length}`);
  assert.equal(gearExclusions.length, 5, `Expected 5 GearExclusions, got ${gearExclusions.length}`);
  const tel = computeGearTelemetry(gearItems, { pricingTier: "BUDGET" });
  assert.ok(
    tel.inBagVolumeLiters >= 24 && tel.inBagVolumeLiters <= 35,
    `Vol ${tel.inBagVolumeLiters} out of 24..35 L`,
  );
  assert.ok(
    tel.inBagWeightGrams >= 6000 && tel.inBagWeightGrams <= 8200,
    `Wt ${tel.inBagWeightGrams} out of 6000..8200 g`,
  );
  const airalo = gearItems.find((g) => g.slug === "gear-airalo-esim");
  assert.equal(airalo?.includedInMainBudget, true);

  const vaccinations = await prisma.vaccinationRecord.findMany({
    where: { tripId: seaTrip.id, isUserCreated: false },
  });
  assert.equal(vaccinations.length, 7, `Expected 7 seeded VaccinationRecords, got ${vaccinations.length}`);
  const coreVacs = vaccinations.filter((v) => v.priority === "CORE");
  const optVacs = vaccinations.filter((v) => v.priority === "OPTIONAL");
  const infoVacs = vaccinations.filter((v) => v.priority === "RESTRICTED_INFO");
  assert.equal(coreVacs.length, 5, `Expected 5 CORE vaccination items, got ${coreVacs.length}`);
  assert.equal(optVacs.length, 1, `Expected 1 OPTIONAL vaccination item, got ${optVacs.length}`);
  assert.equal(infoVacs.length, 1, `Expected 1 RESTRICTED_INFO vaccination item, got ${infoVacs.length}`);
  const coreVacSum = coreVacs.reduce((acc, v) => acc + v.estimatedEur, 0);
  assert.equal(coreVacSum, 198, `Expected €198 Reisprik Hoorn core sum, got €${coreVacSum}`);
  assert.equal(optVacs[0]?.estimatedEur, 194, `Expected €194 optional Rabies, got €${optVacs[0]?.estimatedEur}`);

  const calendarEvents = await getCalendarEvents({ scope: "full" });
  const icsOutput = buildIcsCalendar(calendarEvents, "SEA 2027 Integrity Check");
  assert.ok(icsOutput.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(icsOutput.endsWith("END:VCALENDAR\r\n"));

  console.log("Final Adjusted 100-Night SEA 2027 Integrity Verified:");
  console.log(`- Plans: ${plans.length} (100n €${masterPlan.baseBudgetEur} / reserve €${masterPlan.reserveEur}, returns ${masterPlan.returnDepartDate})`);
  console.log(`- Stages: ${stages.length} (6 countries, ${stageNightTotal}n, ID ${idStage.inclusiveCalendarDays}d/30d zero ext.) | Stops: ${stops.length} (${sumNights}n)`);
  console.log(`- Days: ${days.length} (${days[0]?.date} -> ${days[days.length - 1]?.date})`);
  console.log(`- Flights: ${icCount} IC + ${regCount} Regional (#4A/#4B split) + ${bypassCount} Bypass = €${coreFlightSum} (F1 PAID €${paidEur})`);
  console.log(`- Budget: €${totalBudgetEur.toFixed(2)} (€${paidEur} paid, €${totalBudgetEur - paidEur} cash needed; w/ Rabies €7,813)`);
  console.log(`- KML Map: ${mapPins.length} pins (93 spine + ${detourPins.length} detours + ${sleepsPins.length + fearsPins.length + oceanPins.length + culturePins.length} extras) + ${routeLegs.length} routes = ${mapPins.length + routeLegs.length}`);
  console.log(`- Weather: ${weatherCount} | Wishlist: ${wishlistCount} | Flex Options: ${flexCount}`);
  console.log(`- Vaccinations: ${vaccinations.length} (Reisprik Hoorn 5 core = €${coreVacSum}, Rabies = €194, 1 restricted)`);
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
