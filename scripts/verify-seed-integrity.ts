import assert from "node:assert/strict";
import { FlightScope, PrismaClient, TaskPhase } from "@prisma/client";
import { computeGearTelemetry } from "../src/lib/gear";
import { buildIcsCalendar } from "../src/lib/ics";
import { getCalendarEvents } from "../src/server/services/calendar";

const prisma = new PrismaClient();

/**
 * Deterministic verification script validating database, seed accuracy, and RFC 5545 .ics export.
 */
async function main(): Promise<void> {
  const seaTrip = await prisma.trip.findUnique({ where: { slug: "sea-2027-solo" } });
  assert.ok(seaTrip, "Missing sea-2027-solo Trip");

  const plans = await prisma.tripPlan.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(plans.length, 2, `Expected 2 TripPlans, got ${plans.length}`);
  const masterPlan = plans.find((p) => p.slug === "master-77n");
  const altPlan = plans.find((p) => p.slug === "alt-73n");
  assert.ok(masterPlan, "Missing master-77n plan");
  assert.ok(altPlan, "Missing alt-73n plan");
  assert.equal(masterPlan.totalNights, 77);
  assert.equal(altPlan.totalNights, 73);
  assert.equal(masterPlan.baseBudgetEur, 4933.05);
  assert.equal(altPlan.baseBudgetEur, 4781.26);

  const stages = await prisma.countryStage.findMany({
    where: { tripId: seaTrip.id },
    include: { stops: true },
    orderBy: { orderIndex: "asc" },
  });
  assert.equal(stages.length, 4, `Expected 4 CountryStages, got ${stages.length}`);

  const stageNightTotal = stages.reduce((acc, s) => acc + s.nights, 0);
  assert.equal(stageNightTotal, 77, `Expected 77 stage nights, got ${stageNightTotal}`);

  const expectedByCountry: Record<string, { nights77: number; nights73: number }> = {
    TH: { nights77: 21, nights73: 21 },
    MY: { nights77: 21, nights73: 21 },
    SG: { nights77: 3, nights73: 3 },
    ID: { nights77: 32, nights73: 28 },
  };

  let stopNights77 = 0;
  let stopNights73 = 0;
  for (const stage of stages) {
    const sum77 = stage.stops.reduce((acc, stop) => acc + stop.nights, 0);
    const sum73 = stage.stops.reduce((acc, stop) => acc + stop.nights73, 0);
    const expected = expectedByCountry[stage.countryCode];
    assert.ok(expected, `Unexpected country code ${stage.countryCode}`);
    assert.equal(sum77, expected.nights77, `${stage.countryCode} 77n stops sum ${sum77} !== ${expected.nights77}`);
    assert.equal(sum73, expected.nights73, `${stage.countryCode} 73n stops sum ${sum73} !== ${expected.nights73}`);
    stopNights77 += sum77;
    stopNights73 += sum73;
  }
  assert.equal(stopNights77, 77);
  assert.equal(stopNights73, 73);

  const days = await prisma.itineraryDay.findMany({
    where: { tripId: seaTrip.id },
    orderBy: { dayNumber: "asc" },
  });
  assert.equal(days.length, 80, `Expected 80 ItineraryDays, got ${days.length}`);
  assert.equal(days[0]?.date, "2027-07-05", "Day 1 must be 2027-07-05");
  assert.equal(days[79]?.date, "2027-09-22", "Day 80 must be 2027-09-22");

  const flights = await prisma.flight.findMany({ where: { tripId: seaTrip.id } });
  const icCount = flights.filter((f) => f.scope === FlightScope.INTERCONTINENTAL_OPTION).length;
  const regCount = flights.filter((f) => f.scope === FlightScope.REGIONAL_CORE).length;
  const bypassCount = flights.filter((f) => f.scope === FlightScope.BYPASS_OPTION).length;
  assert.equal(icCount, 5, `Expected 5 intercontinental options, got ${icCount}`);
  assert.equal(regCount, 4, `Expected 4 regional core flights, got ${regCount}`);
  assert.equal(bypassCount, 2, `Expected 2 bypass options, got ${bypassCount}`);

  const transitCount = await prisma.transitLeg.count({ where: { tripId: seaTrip.id } });
  assert.ok(transitCount >= 18, `Expected >=18 transit legs, got ${transitCount}`);

  const todos = await prisma.todoTask.findMany({ where: { tripId: seaTrip.id } });
  const auditTodos = todos.filter((t) => t.phase === TaskPhase.VERIFICATION_AUDIT);
  assert.equal(auditTodos.length, 6, `Expected 6 VERIFICATION_AUDIT tasks, got ${auditTodos.length}`);
  assert.ok(todos.some((t) => t.dueDate === "2026-12-31"), "Missing Dec 31, 2026 urgent deadline");

  const links = await prisma.bookingLink.findMany({ where: { tripId: seaTrip.id } });
  const govLinks = links.filter((l) => l.isOfficialGov);
  assert.ok(govLinks.length >= 15, `Expected >=15 official gov links, got ${govLinks.length}`);
  for (const requiredDomain of [
    "tdac.immigration.go.th",
    "imigresen-online.imi.gov.my",
    "eservices.ica.gov.sg",
    "evisa.imigrasi.go.id",
    "lovebali.baliprov.go.id",
  ]) {
    const match = govLinks.find((l) => l.url.includes(requiredDomain));
    assert.ok(match, `Missing official gov link for ${requiredDomain}`);
    assert.ok(match.scamWarning, `Missing scam warning on ${requiredDomain}`);
  }

  const risks = await prisma.riskAndPlanB.findMany({ where: { tripId: seaTrip.id } });
  assert.ok(risks.length >= 14, `Expected >=14 risks/Plan Bs, got ${risks.length}`);

  const budgetItems = await prisma.budgetItem.findMany({
    where: { tripId: seaTrip.id, isUserCreated: false },
  });
  const totalBudgetEur = budgetItems.reduce((acc, item) => acc + item.plannedEur, 0);
  assert.ok(
    Math.abs(totalBudgetEur - 4933.05) <= 0.05,
    `Expected seeded budget ~€4,933.05 (±0.05), got €${totalBudgetEur.toFixed(2)}`,
  );

  const toggles = await prisma.budgetScenarioToggle.findMany({ where: { tripId: seaTrip.id } });
  assert.equal(toggles.length, 7, `Expected 7 modular scenario toggles, got ${toggles.length}`);

  // Validate RFC 5545 .ics export across all database events
  const calendarEvents = await getCalendarEvents({ scope: "full" });
  assert.ok(calendarEvents.length > 50, `Expected >50 calendar events, got ${calendarEvents.length}`);
  const icsOutput = buildIcsCalendar(calendarEvents, "SEA 2027 Integrity Check");
  assert.ok(icsOutput.startsWith("BEGIN:VCALENDAR\r\n"), "ICS must start with BEGIN:VCALENDAR");
  assert.ok(icsOutput.includes("BEGIN:VTIMEZONE\r\n"), "ICS must include VTIMEZONE blocks");
  assert.ok(icsOutput.includes("DTSTART;TZID=Asia/Bangkok:"), "ICS must include Asia/Bangkok TZID");
  assert.ok(icsOutput.includes("DTSTART;VALUE=DATE:"), "ICS must include VALUE=DATE all-day events");
  assert.ok(icsOutput.endsWith("END:VCALENDAR\r\n"), "ICS must end with END:VCALENDAR");

  // Validate One-Bag Gear & Packing Integrity
  const gearItems = await prisma.gearItem.findMany({
    where: { tripId: seaTrip.id },
    orderBy: { orderIndex: "asc" },
  });
  const gearExclusions = await prisma.gearExclusion.findMany({
    where: { tripId: seaTrip.id },
  });
  assert.equal(gearItems.length, 29, `Expected 29 GearItems, got ${gearItems.length}`);
  assert.equal(gearExclusions.length, 6, `Expected 6 GearExclusions, got ${gearExclusions.length}`);

  const telemetry = computeGearTelemetry(gearItems, { pricingTier: "BUDGET" });
  assert.ok(
    telemetry.inBagVolumeLiters >= 24 && telemetry.inBagVolumeLiters <= 35,
    `Expected in-bag volume 24..35 L, got ${telemetry.inBagVolumeLiters} L`,
  );
  assert.ok(
    telemetry.inBagWeightGrams >= 6000 && telemetry.inBagWeightGrams <= 8200,
    `Expected in-bag weight 6000..8200 g, got ${telemetry.inBagWeightGrams} g`,
  );

  const airaloGear = gearItems.find((g) => g.slug === "gear-airalo-esim");
  assert.ok(airaloGear, "Missing Airalo eSIM gear record");
  assert.equal(airaloGear.includedInMainBudget, true, "Airalo eSIM must have includedInMainBudget: true");
  const expectedNonMainBudgetSum = gearItems
    .filter((g) => !g.includedInMainBudget && g.status === "TO_BUY")
    .reduce((acc, g) => acc + g.budgetPriceEur * g.quantity, 0);
  assert.ok(
    Math.abs(telemetry.stillToBuyEur - expectedNonMainBudgetSum) <= 0.02,
    `Gear spend must exclude includedInMainBudget items: got €${telemetry.stillToBuyEur}, expected €${expectedNonMainBudgetSum.toFixed(2)}`,
  );

  for (const g of gearItems) {
    for (const candidateUrl of [g.purchaseUrl, g.altPurchaseUrl]) {
      if (!candidateUrl) continue;
      const parsed = new URL(candidateUrl);
      assert.equal(parsed.protocol, "https:", `Gear URL must use https:// (${candidateUrl})`);
    }
  }

  console.log("Full Seed & .ics Integrity Verified:");
  console.log(`- Plans: ${plans.length} (77n €${masterPlan.baseBudgetEur} & 73n €${altPlan.baseBudgetEur})`);
  console.log(`- Stops: 77n (${stopNights77}) / 73n (${stopNights73})`);
  console.log(`- Days: ${days.length} (${days[0]?.date} -> ${days[79]?.date})`);
  console.log(`- Flights: ${icCount} IC + ${regCount} Regional + ${bypassCount} Bypass`);
  console.log(`- Transit legs: ${transitCount}`);
  console.log(`- Todos: ${todos.length} (incl. ${auditTodos.length} audit checks)`);
  console.log(`- Links: ${links.length} (${govLinks.length} official gov)`);
  console.log(`- Risks & Plan Bs: ${risks.length}`);
  console.log(`- Seeded 77n Budget Sum: €${totalBudgetEur.toFixed(2)} + ${toggles.length} toggles`);
  console.log(`- RFC 5545 .ics Events: ${calendarEvents.length}`);
  console.log(
    `- One-Bag Gear: ${gearItems.length} items (${telemetry.inBagVolumeLiters} L / 40 L, ${telemetry.inBagWeightKg} kg in-bag) + ${gearExclusions.length} exclusions`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Verification failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
