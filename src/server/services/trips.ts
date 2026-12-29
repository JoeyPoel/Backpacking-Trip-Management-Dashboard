import * as React from "react";
import { Prisma, type Trip } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { TripAdjustPayload, TripImportPayload } from "@/lib/trip-import-schema";
import { parseHostelsJson, parseStringArray } from "@/lib/utils";

/**
 * Wraps a server read function with `React.cache` when running inside the `react-server`
 * runtime, falling back to a no-op wrapper inside CLI scripts and Vitest.
 */
const cachePerRequest =
  "cache" in React && typeof (React as { cache?: unknown }).cache === "function"
    ? (React as unknown as { cache: <T extends (...args: never[]) => unknown>(fn: T) => T }).cache
    : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function inferDayOfWeek(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  return WEEKDAYS[dt.getUTCDay()] ?? "Mon";
}

function nsSlug(tripSlug: string, rawSlug: string): string {
  if (rawSlug.startsWith(`${tripSlug}--`)) return rawSlug;
  return `${tripSlug}--${rawSlug}`;
}

function stripNsSlug(tripSlug: string, storedSlug: string): string {
  const prefix = `${tripSlug}--`;
  return storedSlug.startsWith(prefix) ? storedSlug.slice(prefix.length) : storedSlug;
}

/**
 * Returns the currently active Trip, falling back to the first Trip in DB.
 * Deduplicated per RSC request via `React.cache`.
 */
export const getActiveTrip = cachePerRequest(async (): Promise<Trip> => {
  const active = await prisma.trip.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (active) return active;

  const first = await prisma.trip.findFirst({ orderBy: { createdAt: "asc" } });
  if (!first) {
    throw new Error("No trips found in database. Run `npx prisma db seed` or import a trip.");
  }
  return first;
});

/**
 * Lists all saved tours with stop/day/budget counts and primary plan metadata.
 * Deduplicated per RSC request via `React.cache`.
 */
export const listTripsWithCounts = cachePerRequest(async () => {
  return prisma.trip.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    include: {
      plans: { orderBy: { totalNights: "desc" } },
      stages: { orderBy: { orderIndex: "asc" } },
      _count: {
        select: {
          stops: true,
          days: true,
          flights: true,
          transitLegs: true,
          todoTasks: true,
          budgetItems: true,
          risks: true,
        },
      },
    },
  });
});

/**
 * Switches which saved Tour (`Trip`) is globally active.
 */
export async function activateTrip(tripId: string): Promise<Trip> {
  return prisma.$transaction(async (tx) => {
    const target = await tx.trip.findUnique({ where: { id: tripId } });
    if (!target) {
      throw new Error(`Trip not found: ${tripId}`);
    }
    await tx.trip.updateMany({ data: { isActive: false } });
    return tx.trip.update({
      where: { id: tripId },
      data: { isActive: true },
    });
  });
}

/**
 * Deletes a saved Tour, guarding against deleting the last remaining trip in the database.
 */
export async function deleteTrip(tripId: string): Promise<{ deletedId: string }> {
  return prisma.$transaction(async (tx) => {
    const all = await tx.trip.findMany({ orderBy: { createdAt: "asc" } });
    if (all.length <= 1) {
      throw new Error("Cannot delete the sole remaining tour. Import or create another tour first.");
    }
    const target = all.find((t) => t.id === tripId);
    if (!target) {
      throw new Error(`Trip not found: ${tripId}`);
    }

    await tx.trip.delete({ where: { id: tripId } });

    if (target.isActive) {
      const next = all.find((t) => t.id !== tripId);
      if (next) {
        await tx.trip.update({ where: { id: next.id }, data: { isActive: true } });
      }
    }

    return { deletedId: tripId };
  });
}

/**
 * Atomically imports a complete AI-generated tour payload (`POST /api/trips/import`)
 * and optionally activates it as the current tour.
 */
export async function importTripPayload(payload: TripImportPayload) {
  const tripSlug = payload.trip.slug;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.trip.findUnique({ where: { slug: tripSlug } });
    if (existing) {
      if (payload.mode === "create") {
        throw new Error(`A tour with slug "${tripSlug}" already exists.`);
      }
      await tx.trip.delete({ where: { id: existing.id } });
    }

    if (payload.activate) {
      await tx.trip.updateMany({ data: { isActive: false } });
    }

    const trip = await tx.trip.create({
      data: {
        slug: tripSlug,
        title: payload.trip.title,
        subtitle: payload.trip.subtitle,
        regionLabel: payload.trip.regionLabel,
        coverImage: payload.trip.coverImage,
        homeCurrency: payload.trip.homeCurrency,
        isActive: payload.activate,
        isSeeded: false,
        notes: payload.trip.notes ?? null,
      },
    });

    const arrivalGroundDate = payload.trip.arrivalGroundDate ?? payload.trip.outboundDate;
    const returnLandNlDate = payload.trip.returnLandNlDate ?? payload.trip.returnDepartDate;
    const totalDaysDoorToDoor = payload.trip.totalDaysDoorToDoor ?? payload.trip.totalNights + 1;

    await tx.tripPlan.create({
      data: {
        tripId: trip.id,
        slug: `${tripSlug}--plan-main`,
        name: `${payload.trip.totalNights}-Night Plan`,
        description: payload.trip.subtitle,
        outboundDate: payload.trip.outboundDate,
        arrivalGroundDate,
        returnDepartDate: payload.trip.returnDepartDate,
        returnLandNlDate,
        totalNights: payload.trip.totalNights,
        totalDaysDoorToDoor,
        baseBudgetEur: payload.trip.baseBudgetEur,
        reserveEur: payload.trip.reserveEur,
        indonesiaVisaType: payload.trip.primaryVisaSummary,
        isActive: true,
        fxRatesJson: JSON.stringify(payload.trip.fxRates),
        fxReferenceDate: payload.trip.fxReferenceDate,
        sourceDoc: "AI Import",
        notes: payload.trip.notes ?? null,
        isUserCreated: true,
      },
    });

    const stageIdsByCode: Record<string, string> = {};
    for (let i = 0; i < payload.stages.length; i += 1) {
      const s = payload.stages[i]!;
      const createdStage = await tx.countryStage.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `stage-${s.countryCode.toLowerCase()}-${i + 1}`),
          countryCode: s.countryCode.toUpperCase(),
          name: s.name,
          orderIndex: i + 1,
          entryDate: s.entryDate,
          exitDate: s.exitDate,
          nights: s.nights,
          inclusiveCalendarDays: s.inclusiveCalendarDays ?? s.nights + 1,
          inclusiveCalendarDays73: s.inclusiveCalendarDays ?? s.nights + 1,
          visaType: s.visaType,
          visaLimitDays: s.visaLimitDays,
          visaLimitDays73: s.visaLimitDays,
          arrivalCardName: s.arrivalCardName,
          arrivalCardUrl: s.arrivalCardUrl,
          arrivalCardWindow: s.arrivalCardWindow,
          dailyLivingRateEur: s.dailyLivingRateEur,
          atmRules: s.atmRules,
          criticalCaveats: s.criticalCaveats,
          verificationStatus: s.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
      stageIdsByCode[s.countryCode.toUpperCase()] = createdStage.id;
    }

    const firstStageId = Object.values(stageIdsByCode)[0];
    if (!firstStageId) {
      throw new Error("At least one stage is required.");
    }

    const stopIdsBySlug: Record<string, string> = {};
    for (let i = 0; i < payload.stops.length; i += 1) {
      const st = payload.stops[i]!;
      const stageId = stageIdsByCode[st.countryCode.toUpperCase()] ?? firstStageId;
      const createdStop = await tx.itineraryStop.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, st.slug),
          stageId,
          orderIndex: i + 1,
          title: st.title,
          location: st.location,
          category: st.category,
          startDate: st.startDate,
          endDate: st.endDate,
          nights: st.nights,
          nights73: st.nights,
          timezone: st.timezone,
          isBundledNight: st.isBundledNight,
          imageUrl: st.imageUrl ?? null,
          recommendedHostelsJson: JSON.stringify(st.recommendedHostels),
          priceRangeNote: st.priceRangeNote,
          operationalWarningsJson: JSON.stringify(st.operationalWarnings),
          verificationStatus: st.verificationStatus,
          sourceDoc: "AI Import",
          notes: st.notes ?? null,
          isUserCreated: true,
        },
      });
      stopIdsBySlug[st.slug] = createdStop.id;
    }

    const firstStopId = Object.values(stopIdsBySlug)[0];
    if (!firstStopId) {
      throw new Error("At least one stop is required.");
    }

    for (const d of payload.days) {
      const stopId = stopIdsBySlug[d.stopSlug] ?? firstStopId;
      const createdDay = await tx.itineraryDay.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `day-${String(d.dayNumber).padStart(2, "0")}-${d.date}`),
          stopId,
          dayNumber: d.dayNumber,
          date: d.date,
          dayOfWeek: d.dayOfWeek || inferDayOfWeek(d.date),
          title: d.title,
          summary: d.summary,
          countryCode: d.countryCode.toUpperCase(),
          timezone: d.timezone,
          holidayOrClosure: d.holidayOrClosure ?? null,
          isTransitDay: d.isTransitDay,
          isBufferDay: d.isBufferDay,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });

      for (let j = 0; j < d.activities.length; j += 1) {
        const act = d.activities[j]!;
        await tx.dayActivity.create({
          data: {
            slug: nsSlug(tripSlug, `act-d${d.dayNumber}-${j + 1}-${Date.now().toString(36)}-${j}`),
            dayId: createdDay.id,
            orderIndex: j + 1,
            timeSlot: act.timeSlot ?? null,
            title: act.title,
            category: act.category,
            localCostAmount: act.localCostAmount ?? null,
            localCurrency: act.localCurrency ?? null,
            eurCost: act.eurCost ?? null,
            operationalWarning: act.operationalWarning ?? null,
            holidayClosureTag: act.holidayClosureTag ?? null,
            bookingUrl: act.bookingUrl ?? null,
            imageUrl: act.imageUrl ?? null,
            verificationStatus: act.verificationStatus,
            sourceDoc: "AI Import",
            isUserCreated: true,
          },
        });
      }
    }

    for (let i = 0; i < payload.flights.length; i += 1) {
      const fl = payload.flights[i]!;
      await tx.flight.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `flt-${i + 1}-${fl.originIata}-${fl.destinationIata}`.toLowerCase()),
          scope: fl.scope,
          title: fl.title,
          originIata: fl.originIata,
          destinationIata: fl.destinationIata,
          airline: fl.airline,
          flightNumber: fl.flightNumber ?? null,
          targetDate: fl.targetDate,
          targetTimeWindow: fl.targetTimeWindow,
          timezone: fl.timezone,
          benchmarkPriceNote: fl.benchmarkPriceNote,
          targetBudgetEur: fl.targetBudgetEur,
          baggageRule: fl.baggageRule,
          baggageTrapWarning: fl.baggageTrapWarning ?? null,
          bookingWindow: fl.bookingWindow,
          transitRiskNote: fl.transitRiskNote ?? null,
          bookingUrl: fl.bookingUrl ?? null,
          isRecommended: fl.isRecommended,
          verificationStatus: fl.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.transitLegs.length; i += 1) {
      const tr = payload.transitLegs[i]!;
      await tx.transitLeg.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `tr-${i + 1}`),
          orderIndex: i + 1,
          countryCode: tr.countryCode.toUpperCase(),
          mode: tr.mode,
          title: tr.title,
          operator: tr.operator,
          departureHub: tr.departureHub,
          arrivalHub: tr.arrivalHub,
          targetDate: tr.targetDate,
          scheduleText: tr.scheduleText,
          timezone: tr.timezone,
          localCostText: tr.localCostText,
          eurCost: tr.eurCost,
          bookingLeadTime: tr.bookingLeadTime,
          bookingUrl: tr.bookingUrl ?? null,
          criticalWarning: tr.criticalWarning ?? null,
          verificationStatus: tr.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.todos.length; i += 1) {
      const td = payload.todos[i]!;
      await tx.todoTask.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `todo-${i + 1}`),
          orderIndex: i + 1,
          title: td.title,
          description: td.description,
          phase: td.phase,
          dueDate: td.dueDate ?? null,
          windowLabel: td.windowLabel,
          priority: td.priority,
          linkedUrl: td.linkedUrl ?? null,
          stopId: td.stopSlug ? (stopIdsBySlug[td.stopSlug] ?? null) : null,
          verificationStatus: td.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.links.length; i += 1) {
      const lnk = payload.links[i]!;
      const cc = lnk.countryCode?.toUpperCase() ?? null;
      await tx.bookingLink.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `lnk-${i + 1}`),
          title: lnk.title,
          url: lnk.url,
          category: lnk.category,
          countryCode: cc,
          stageId: cc ? (stageIdsByCode[cc] ?? null) : null,
          isOfficialGov: lnk.isOfficialGov,
          scamWarning: lnk.scamWarning ?? null,
          whenToUse: lnk.whenToUse,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.risks.length; i += 1) {
      const rk = payload.risks[i]!;
      const cc = rk.countryCode?.toUpperCase() ?? null;
      await tx.riskAndPlanB.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `risk-${i + 1}`),
          title: rk.title,
          category: rk.category,
          severity: rk.severity,
          countryCode: cc,
          stageId: cc ? (stageIdsByCode[cc] ?? null) : null,
          affectedDates: rk.affectedDates,
          affectedStops: rk.affectedStops,
          verifiedRule: rk.verifiedRule,
          builtInMitigation: rk.builtInMitigation,
          planBAction: rk.planBAction,
          planBDeltaEur: rk.planBDeltaEur,
          liveCheckUrl: rk.liveCheckUrl ?? null,
          verificationStatus: rk.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.budgetItems.length; i += 1) {
      const bi = payload.budgetItems[i]!;
      await tx.budgetItem.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `budget-${i + 1}`),
          orderIndex: i + 1,
          pillar: bi.pillar,
          title: bi.title,
          countryCode: bi.countryCode?.toUpperCase() ?? null,
          localPriceText: bi.localPriceText,
          localAmount: bi.localAmount ?? null,
          localCurrency: bi.localCurrency ?? null,
          plannedEur: bi.plannedEur,
          stopId: bi.stopSlug ? (stopIdsBySlug[bi.stopSlug] ?? null) : null,
          verificationStatus: bi.verificationStatus,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.scenarioToggles.length; i += 1) {
      const tg = payload.scenarioToggles[i]!;
      await tx.budgetScenarioToggle.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `scen-${i + 1}`),
          orderIndex: i + 1,
          title: tg.title,
          description: tg.description,
          kind: tg.kind,
          deltaEur: tg.deltaEur,
          isEnabled: tg.isEnabled,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < payload.notes.length; i += 1) {
      const nt = payload.notes[i]!;
      await tx.tripNote.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(tripSlug, `note-${i + 1}`),
          title: nt.title,
          content: nt.content,
          tagsJson: JSON.stringify(nt.tags),
          isPinned: nt.isPinned,
          sourceDoc: "AI Import",
          isUserCreated: true,
        },
      });
    }

    return {
      trip,
      counts: {
        stages: payload.stages.length,
        stops: payload.stops.length,
        days: payload.days.length,
        flights: payload.flights.length,
        transitLegs: payload.transitLegs.length,
        todos: payload.todos.length,
        budgetItems: payload.budgetItems.length,
      },
    };
  });
}

/**
 * Exports a saved tour in clean AI-readable JSON matching `tripImportSchema`.
 */
export async function exportTripPayload(tripId: string): Promise<TripImportPayload> {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      plans: { orderBy: { totalNights: "desc" } },
      stages: { orderBy: { orderIndex: "asc" } },
      stops: { orderBy: { orderIndex: "asc" }, include: { stage: true } },
      days: {
        orderBy: { dayNumber: "asc" },
        include: { stop: true, activities: { orderBy: { orderIndex: "asc" } } },
      },
      flights: { orderBy: { targetDate: "asc" } },
      transitLegs: { orderBy: { orderIndex: "asc" } },
      todoTasks: { orderBy: { orderIndex: "asc" } },
      bookingLinks: { orderBy: { isOfficialGov: "desc" } },
      risks: { orderBy: { severity: "asc" } },
      budgetItems: { orderBy: { orderIndex: "asc" } },
      scenarioToggles: { orderBy: { orderIndex: "asc" } },
      tripNotes: { orderBy: { isPinned: "desc" } },
    },
  });

  if (!trip) {
    throw new Error(`Trip not found: ${tripId}`);
  }

  const activePlan = trip.plans.find((p) => p.isActive) ?? trip.plans[0];
  let parsedFx: Record<string, number> = { EUR: 1 };
  if (activePlan?.fxRatesJson) {
    try {
      const raw: unknown = JSON.parse(activePlan.fxRatesJson);
      if (typeof raw === "object" && raw !== null) {
        parsedFx = raw as Record<string, number>;
      }
    } catch (error: unknown) {
      console.error("Failed to parse fxRatesJson during export:", error);
    }
  }

  return {
    activate: true,
    mode: "upsert",
    trip: {
      slug: trip.slug,
      title: trip.title,
      subtitle: trip.subtitle,
      regionLabel: trip.regionLabel,
      coverImage: trip.coverImage,
      homeCurrency: trip.homeCurrency,
      outboundDate: activePlan?.outboundDate ?? "2027-07-05",
      arrivalGroundDate: activePlan?.arrivalGroundDate ?? activePlan?.outboundDate ?? "2027-07-05",
      returnDepartDate: activePlan?.returnDepartDate ?? "2027-07-15",
      returnLandNlDate: activePlan?.returnLandNlDate ?? activePlan?.returnDepartDate ?? "2027-07-15",
      totalNights: activePlan?.totalNights ?? trip.stops.reduce((acc, s) => acc + s.nights, 0),
      totalDaysDoorToDoor: activePlan?.totalDaysDoorToDoor ?? trip.days.length,
      baseBudgetEur: activePlan?.baseBudgetEur ?? 0,
      reserveEur: activePlan?.reserveEur ?? 0,
      primaryVisaSummary: activePlan?.indonesiaVisaType ?? "Verify entry rules",
      fxRates: parsedFx,
      fxReferenceDate: activePlan?.fxReferenceDate ?? "2026-12-04",
      notes: trip.notes,
    },
    stages: trip.stages.map((st) => ({
      countryCode: st.countryCode,
      name: st.name,
      entryDate: st.entryDate,
      exitDate: st.exitDate,
      nights: st.nights,
      inclusiveCalendarDays: st.inclusiveCalendarDays,
      visaType: st.visaType,
      visaLimitDays: st.visaLimitDays,
      arrivalCardName: st.arrivalCardName,
      arrivalCardUrl: st.arrivalCardUrl,
      arrivalCardWindow: st.arrivalCardWindow,
      dailyLivingRateEur: st.dailyLivingRateEur,
      atmRules: st.atmRules,
      criticalCaveats: st.criticalCaveats,
      verificationStatus: st.verificationStatus,
    })),
    stops: trip.stops.map((st) => ({
      slug: stripNsSlug(trip.slug, st.slug),
      countryCode: st.stage.countryCode,
      title: st.title,
      location: st.location,
      category: st.category,
      startDate: st.startDate,
      endDate: st.endDate,
      nights: st.nights,
      timezone: st.timezone,
      isBundledNight: st.isBundledNight,
      imageUrl: st.imageUrl,
      recommendedHostels: parseHostelsJson(st.recommendedHostelsJson),
      priceRangeNote: st.priceRangeNote,
      operationalWarnings: parseStringArray(st.operationalWarningsJson),
      verificationStatus: st.verificationStatus,
      notes: st.notes,
    })),
    days: trip.days.map((d) => ({
      dayNumber: d.dayNumber,
      date: d.date,
      dayOfWeek: d.dayOfWeek,
      stopSlug: stripNsSlug(trip.slug, d.stop.slug),
      countryCode: d.countryCode,
      timezone: d.timezone,
      title: d.title,
      summary: d.summary,
      holidayOrClosure: d.holidayOrClosure,
      isTransitDay: d.isTransitDay,
      isBufferDay: d.isBufferDay,
      activities: d.activities.map((a) => ({
        timeSlot: a.timeSlot,
        title: a.title,
        category: a.category,
        localCostAmount: a.localCostAmount,
        localCurrency: a.localCurrency,
        eurCost: a.eurCost,
        operationalWarning: a.operationalWarning,
        holidayClosureTag: a.holidayClosureTag,
        bookingUrl: a.bookingUrl,
        imageUrl: a.imageUrl,
        verificationStatus: a.verificationStatus,
      })),
    })),
    flights: trip.flights.map((f) => ({
      scope: f.scope,
      title: f.title,
      originIata: f.originIata,
      destinationIata: f.destinationIata,
      airline: f.airline,
      flightNumber: f.flightNumber,
      targetDate: f.targetDate,
      targetTimeWindow: f.targetTimeWindow,
      timezone: f.timezone,
      benchmarkPriceNote: f.benchmarkPriceNote,
      targetBudgetEur: f.targetBudgetEur,
      baggageRule: f.baggageRule,
      baggageTrapWarning: f.baggageTrapWarning,
      bookingWindow: f.bookingWindow,
      transitRiskNote: f.transitRiskNote,
      bookingUrl: f.bookingUrl,
      isRecommended: f.isRecommended,
      verificationStatus: f.verificationStatus,
    })),
    transitLegs: trip.transitLegs.map((tr) => ({
      countryCode: tr.countryCode,
      mode: tr.mode,
      title: tr.title,
      operator: tr.operator,
      departureHub: tr.departureHub,
      arrivalHub: tr.arrivalHub,
      targetDate: tr.targetDate,
      scheduleText: tr.scheduleText,
      timezone: tr.timezone,
      localCostText: tr.localCostText,
      eurCost: tr.eurCost,
      bookingLeadTime: tr.bookingLeadTime,
      bookingUrl: tr.bookingUrl,
      criticalWarning: tr.criticalWarning,
      verificationStatus: tr.verificationStatus,
    })),
    todos: trip.todoTasks.map((td) => ({
      title: td.title,
      description: td.description,
      phase: td.phase,
      dueDate: td.dueDate,
      windowLabel: td.windowLabel,
      priority: td.priority,
      linkedUrl: td.linkedUrl,
      verificationStatus: td.verificationStatus,
    })),
    links: trip.bookingLinks.map((l) => ({
      title: l.title,
      url: l.url,
      category: l.category,
      countryCode: l.countryCode,
      isOfficialGov: l.isOfficialGov,
      scamWarning: l.scamWarning,
      whenToUse: l.whenToUse,
    })),
    risks: trip.risks.map((r) => ({
      title: r.title,
      category: r.category,
      severity: r.severity,
      countryCode: r.countryCode,
      affectedDates: r.affectedDates,
      affectedStops: r.affectedStops,
      verifiedRule: r.verifiedRule,
      builtInMitigation: r.builtInMitigation,
      planBAction: r.planBAction,
      planBDeltaEur: r.planBDeltaEur,
      liveCheckUrl: r.liveCheckUrl,
      verificationStatus: r.verificationStatus,
    })),
    budgetItems: trip.budgetItems.map((b) => ({
      pillar: b.pillar,
      title: b.title,
      countryCode: b.countryCode,
      localPriceText: b.localPriceText,
      localAmount: b.localAmount,
      localCurrency: b.localCurrency,
      plannedEur: b.plannedEur,
      verificationStatus: b.verificationStatus,
    })),
    scenarioToggles: trip.scenarioToggles.map((tg) => ({
      title: tg.title,
      description: tg.description,
      kind: tg.kind,
      deltaEur: tg.deltaEur,
      isEnabled: tg.isEnabled,
    })),
    notes: trip.tripNotes.map((n) => ({
      title: n.title,
      content: n.content,
      tags: parseStringArray(n.tagsJson),
      isPinned: n.isPinned,
    })),
  };
}

/**
 * Applies a non-destructive AI adjustment patch (`PATCH /api/trips/[id]/adjust`)
 * preserving existing user bookings, PNR codes, and paid items.
 */
export async function adjustTripPayload(tripId: string, patch: TripAdjustPayload) {
  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.findUnique({
      where: { id: tripId },
      include: {
        plans: true,
        stages: true,
        stops: true,
      },
    });
    if (!trip) {
      throw new Error(`Trip not found: ${tripId}`);
    }

    const applied = {
      stopsAdded: 0,
      stopsUpdated: 0,
      stopsRemoved: 0,
      daysUpserted: 0,
      activitiesAdded: 0,
      flightsAdded: 0,
      transitAdded: 0,
      todosAdded: 0,
      budgetAdded: 0,
      notesAdded: 0,
    };

    if (patch.updateTrip) {
      await tx.trip.update({
        where: { id: trip.id },
        data: {
          ...(patch.updateTrip.title ? { title: patch.updateTrip.title } : {}),
          ...(patch.updateTrip.subtitle ? { subtitle: patch.updateTrip.subtitle } : {}),
          ...(patch.updateTrip.notes !== undefined ? { notes: patch.updateTrip.notes } : {}),
        },
      });
      const activePlan = trip.plans.find((p) => p.isActive) ?? trip.plans[0];
      if (activePlan) {
        await tx.tripPlan.update({
          where: { id: activePlan.id },
          data: {
            ...(patch.updateTrip.outboundDate
              ? { outboundDate: patch.updateTrip.outboundDate }
              : {}),
            ...(patch.updateTrip.returnDepartDate
              ? { returnDepartDate: patch.updateTrip.returnDepartDate }
              : {}),
            ...(patch.updateTrip.baseBudgetEur !== undefined
              ? { baseBudgetEur: patch.updateTrip.baseBudgetEur }
              : {}),
            ...(patch.updateTrip.reserveEur !== undefined
              ? { reserveEur: patch.updateTrip.reserveEur }
              : {}),
          },
        });
      }
    }

    const stageByCode: Record<string, string> = {};
    for (const s of trip.stages) {
      stageByCode[s.countryCode] = s.id;
    }

    let nextStageOrder = trip.stages.length + 1;
    for (const st of patch.addStages) {
      const created = await tx.countryStage.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `stage-${st.countryCode.toLowerCase()}-${Date.now().toString(36)}`),
          countryCode: st.countryCode.toUpperCase(),
          name: st.name,
          orderIndex: nextStageOrder,
          entryDate: st.entryDate,
          exitDate: st.exitDate,
          nights: st.nights,
          inclusiveCalendarDays: st.inclusiveCalendarDays ?? st.nights + 1,
          inclusiveCalendarDays73: st.inclusiveCalendarDays ?? st.nights + 1,
          visaType: st.visaType,
          visaLimitDays: st.visaLimitDays,
          visaLimitDays73: st.visaLimitDays,
          arrivalCardName: st.arrivalCardName,
          arrivalCardUrl: st.arrivalCardUrl,
          arrivalCardWindow: st.arrivalCardWindow,
          dailyLivingRateEur: st.dailyLivingRateEur,
          atmRules: st.atmRules,
          criticalCaveats: st.criticalCaveats,
          verificationStatus: st.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      stageByCode[st.countryCode.toUpperCase()] = created.id;
      nextStageOrder += 1;
    }

    const fallbackStageId = Object.values(stageByCode)[0];
    if (!fallbackStageId) {
      throw new Error("Trip has no CountryStage to attach stops.");
    }

    const stopByRawSlug: Record<string, string> = {};
    for (const st of trip.stops) {
      stopByRawSlug[st.slug] = st.id;
      stopByRawSlug[stripNsSlug(trip.slug, st.slug)] = st.id;
    }

    let nextStopOrder = trip.stops.length + 1;
    for (const st of patch.addStops) {
      const stageId = stageByCode[st.countryCode.toUpperCase()] ?? fallbackStageId;
      const created = await tx.itineraryStop.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, st.slug),
          stageId,
          orderIndex: nextStopOrder,
          title: st.title,
          location: st.location,
          category: st.category,
          startDate: st.startDate,
          endDate: st.endDate,
          nights: st.nights,
          nights73: st.nights,
          timezone: st.timezone,
          isBundledNight: st.isBundledNight,
          imageUrl: st.imageUrl ?? null,
          recommendedHostelsJson: JSON.stringify(st.recommendedHostels),
          priceRangeNote: st.priceRangeNote,
          operationalWarningsJson: JSON.stringify(st.operationalWarnings),
          verificationStatus: st.verificationStatus,
          sourceDoc: "AI Adjust",
          notes: st.notes ?? null,
          isUserCreated: true,
        },
      });
      stopByRawSlug[st.slug] = created.id;
      nextStopOrder += 1;
      applied.stopsAdded += 1;
    }

    for (const upd of patch.updateStops) {
      const stopId = stopByRawSlug[upd.slug];
      if (!stopId) continue;
      const data: Prisma.ItineraryStopUpdateInput = {};
      if (upd.title !== undefined) data.title = upd.title;
      if (upd.startDate !== undefined) data.startDate = upd.startDate;
      if (upd.endDate !== undefined) data.endDate = upd.endDate;
      if (upd.nights !== undefined) data.nights = upd.nights;
      if (upd.priceRangeNote !== undefined) data.priceRangeNote = upd.priceRangeNote;
      if (upd.operationalWarnings !== undefined) {
        data.operationalWarningsJson = JSON.stringify(upd.operationalWarnings);
      }
      if (upd.bookingStatus !== undefined) data.bookingStatus = upd.bookingStatus;
      if (upd.notes !== undefined) data.notes = upd.notes;

      await tx.itineraryStop.update({ where: { id: stopId }, data });
      applied.stopsUpdated += 1;
    }

    for (const rmSlug of patch.removeStopSlugs) {
      const stopId = stopByRawSlug[rmSlug];
      if (!stopId) continue;
      await tx.itineraryStop.delete({ where: { id: stopId } });
      applied.stopsRemoved += 1;
    }

    const fallbackStopId = Object.values(stopByRawSlug)[0];
    for (const d of patch.upsertDays) {
      const stopId = stopByRawSlug[d.stopSlug] ?? fallbackStopId;
      if (!stopId) continue;
      const dayRecord = await tx.itineraryDay.upsert({
        where: { tripId_date: { tripId: trip.id, date: d.date } },
        create: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `day-${String(d.dayNumber).padStart(2, "0")}-${d.date}`),
          stopId,
          dayNumber: d.dayNumber,
          date: d.date,
          dayOfWeek: d.dayOfWeek || inferDayOfWeek(d.date),
          title: d.title,
          summary: d.summary,
          countryCode: d.countryCode.toUpperCase(),
          timezone: d.timezone,
          holidayOrClosure: d.holidayOrClosure ?? null,
          isTransitDay: d.isTransitDay,
          isBufferDay: d.isBufferDay,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
        update: {
          stopId,
          title: d.title,
          summary: d.summary,
          holidayOrClosure: d.holidayOrClosure ?? null,
          isTransitDay: d.isTransitDay,
          isBufferDay: d.isBufferDay,
        },
      });
      applied.daysUpserted += 1;

      for (let j = 0; j < d.activities.length; j += 1) {
        const act = d.activities[j]!;
        await tx.dayActivity.create({
          data: {
            slug: nsSlug(trip.slug, `adj-act-${Date.now().toString(36)}-${j}`),
            dayId: dayRecord.id,
            orderIndex: j + 100,
            timeSlot: act.timeSlot ?? null,
            title: act.title,
            category: act.category,
            localCostAmount: act.localCostAmount ?? null,
            localCurrency: act.localCurrency ?? null,
            eurCost: act.eurCost ?? null,
            operationalWarning: act.operationalWarning ?? null,
            holidayClosureTag: act.holidayClosureTag ?? null,
            bookingUrl: act.bookingUrl ?? null,
            imageUrl: act.imageUrl ?? null,
            verificationStatus: act.verificationStatus,
            sourceDoc: "AI Adjust",
            isUserCreated: true,
          },
        });
        applied.activitiesAdded += 1;
      }
    }

    for (let i = 0; i < patch.addActivities.length; i += 1) {
      const act = patch.addActivities[i]!;
      const dayRecord = await tx.itineraryDay.findUnique({
        where: { tripId_date: { tripId: trip.id, date: act.date } },
      });
      if (!dayRecord) continue;
      const maxOrder = await tx.dayActivity.aggregate({
        where: { dayId: dayRecord.id },
        _max: { orderIndex: true },
      });
      await tx.dayActivity.create({
        data: {
          slug: nsSlug(trip.slug, `adj-act-${Date.now().toString(36)}-${i}`),
          dayId: dayRecord.id,
          orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
          timeSlot: act.timeSlot ?? null,
          title: act.title,
          category: act.category,
          localCostAmount: act.localCostAmount ?? null,
          localCurrency: act.localCurrency ?? null,
          eurCost: act.eurCost ?? null,
          operationalWarning: act.operationalWarning ?? null,
          holidayClosureTag: act.holidayClosureTag ?? null,
          bookingUrl: act.bookingUrl ?? null,
          imageUrl: act.imageUrl ?? null,
          verificationStatus: act.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      applied.activitiesAdded += 1;
    }

    for (let i = 0; i < patch.addFlights.length; i += 1) {
      const fl = patch.addFlights[i]!;
      await tx.flight.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-flt-${Date.now().toString(36)}-${i}`),
          scope: fl.scope,
          title: fl.title,
          originIata: fl.originIata,
          destinationIata: fl.destinationIata,
          airline: fl.airline,
          flightNumber: fl.flightNumber ?? null,
          targetDate: fl.targetDate,
          targetTimeWindow: fl.targetTimeWindow,
          timezone: fl.timezone,
          benchmarkPriceNote: fl.benchmarkPriceNote,
          targetBudgetEur: fl.targetBudgetEur,
          baggageRule: fl.baggageRule,
          baggageTrapWarning: fl.baggageTrapWarning ?? null,
          bookingWindow: fl.bookingWindow,
          transitRiskNote: fl.transitRiskNote ?? null,
          bookingUrl: fl.bookingUrl ?? null,
          isRecommended: fl.isRecommended,
          verificationStatus: fl.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      applied.flightsAdded += 1;
    }

    const maxTransit = await tx.transitLeg.aggregate({
      where: { tripId: trip.id },
      _max: { orderIndex: true },
    });
    let nextTransitOrder = (maxTransit._max.orderIndex ?? 0) + 1;
    for (let i = 0; i < patch.addTransitLegs.length; i += 1) {
      const tr = patch.addTransitLegs[i]!;
      await tx.transitLeg.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-tr-${Date.now().toString(36)}-${i}`),
          orderIndex: nextTransitOrder,
          countryCode: tr.countryCode.toUpperCase(),
          mode: tr.mode,
          title: tr.title,
          operator: tr.operator,
          departureHub: tr.departureHub,
          arrivalHub: tr.arrivalHub,
          targetDate: tr.targetDate,
          scheduleText: tr.scheduleText,
          timezone: tr.timezone,
          localCostText: tr.localCostText,
          eurCost: tr.eurCost,
          bookingLeadTime: tr.bookingLeadTime,
          bookingUrl: tr.bookingUrl ?? null,
          criticalWarning: tr.criticalWarning ?? null,
          verificationStatus: tr.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      nextTransitOrder += 1;
      applied.transitAdded += 1;
    }

    const maxTodo = await tx.todoTask.aggregate({
      where: { tripId: trip.id },
      _max: { orderIndex: true },
    });
    let nextTodoOrder = (maxTodo._max.orderIndex ?? 0) + 1;
    for (let i = 0; i < patch.addTodos.length; i += 1) {
      const td = patch.addTodos[i]!;
      await tx.todoTask.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-td-${Date.now().toString(36)}-${i}`),
          orderIndex: nextTodoOrder,
          title: td.title,
          description: td.description,
          phase: td.phase,
          dueDate: td.dueDate ?? null,
          windowLabel: td.windowLabel,
          priority: td.priority,
          linkedUrl: td.linkedUrl ?? null,
          stopId: td.stopSlug ? (stopByRawSlug[td.stopSlug] ?? null) : null,
          verificationStatus: td.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      nextTodoOrder += 1;
      applied.todosAdded += 1;
    }

    for (let i = 0; i < patch.addLinks.length; i += 1) {
      const lnk = patch.addLinks[i]!;
      const cc = lnk.countryCode?.toUpperCase() ?? null;
      await tx.bookingLink.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-lnk-${Date.now().toString(36)}-${i}`),
          title: lnk.title,
          url: lnk.url,
          category: lnk.category,
          countryCode: cc,
          stageId: cc ? (stageByCode[cc] ?? null) : null,
          isOfficialGov: lnk.isOfficialGov,
          scamWarning: lnk.scamWarning ?? null,
          whenToUse: lnk.whenToUse,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
    }

    for (let i = 0; i < patch.addRisks.length; i += 1) {
      const rk = patch.addRisks[i]!;
      const cc = rk.countryCode?.toUpperCase() ?? null;
      await tx.riskAndPlanB.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-rk-${Date.now().toString(36)}-${i}`),
          title: rk.title,
          category: rk.category,
          severity: rk.severity,
          countryCode: cc,
          stageId: cc ? (stageByCode[cc] ?? null) : null,
          affectedDates: rk.affectedDates,
          affectedStops: rk.affectedStops,
          verifiedRule: rk.verifiedRule,
          builtInMitigation: rk.builtInMitigation,
          planBAction: rk.planBAction,
          planBDeltaEur: rk.planBDeltaEur,
          liveCheckUrl: rk.liveCheckUrl ?? null,
          verificationStatus: rk.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
    }

    const maxBudget = await tx.budgetItem.aggregate({
      where: { tripId: trip.id },
      _max: { orderIndex: true },
    });
    let nextBudgetOrder = (maxBudget._max.orderIndex ?? 0) + 1;
    for (let i = 0; i < patch.addBudgetItems.length; i += 1) {
      const bi = patch.addBudgetItems[i]!;
      await tx.budgetItem.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-b-${Date.now().toString(36)}-${i}`),
          orderIndex: nextBudgetOrder,
          pillar: bi.pillar,
          title: bi.title,
          countryCode: bi.countryCode?.toUpperCase() ?? null,
          localPriceText: bi.localPriceText,
          localAmount: bi.localAmount ?? null,
          localCurrency: bi.localCurrency ?? null,
          plannedEur: bi.plannedEur,
          stopId: bi.stopSlug ? (stopByRawSlug[bi.stopSlug] ?? null) : null,
          verificationStatus: bi.verificationStatus,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      nextBudgetOrder += 1;
      applied.budgetAdded += 1;
    }

    for (let i = 0; i < patch.addNotes.length; i += 1) {
      const nt = patch.addNotes[i]!;
      await tx.tripNote.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-n-${Date.now().toString(36)}-${i}`),
          title: nt.title,
          content: nt.content,
          tagsJson: JSON.stringify(nt.tags),
          isPinned: nt.isPinned,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      applied.notesAdded += 1;
    }

    if (patch.summaryNote) {
      await tx.tripNote.create({
        data: {
          tripId: trip.id,
          slug: nsSlug(trip.slug, `adj-log-${Date.now().toString(36)}`),
          title: `AI Adjustment (${new Date().toISOString().slice(0, 10)})`,
          content: patch.summaryNote,
          tagsJson: JSON.stringify(["ai-adjustment"]),
          isPinned: false,
          sourceDoc: "AI Adjust",
          isUserCreated: true,
        },
      });
      applied.notesAdded += 1;
    }

    return { tripId: trip.id, summary: applied };
  });
}
