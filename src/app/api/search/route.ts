import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

interface SearchHit {
  id: string;
  kind:
    | "Stop"
    | "Day"
    | "Map Pin"
    | "Flight"
    | "Transit"
    | "Task"
    | "Link"
    | "Risk"
    | "Budget"
    | "Note"
    | "Gear"
    | "Wishlist"
    | "Vaccination";
  title: string;
  subtitle: string;
  href: string;
}

/**
 * Global Command Search (`⌘K`) scoped to the active Trip across all trip models.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    if (!query) {
      return NextResponse.json({ results: [] });
    }

    const activeTrip = await getActiveTrip();
    const tripId = activeTrip.id;

    const [stops, days, flights, transit, todos, links, risks, budget, notes, gear, pins, wishlist, vaccinations] =
      await Promise.all([
        prisma.itineraryStop.findMany({ where: { tripId } }),
        prisma.itineraryDay.findMany({ where: { tripId } }),
        prisma.flight.findMany({ where: { tripId } }),
        prisma.transitLeg.findMany({ where: { tripId } }),
        prisma.todoTask.findMany({ where: { tripId } }),
        prisma.bookingLink.findMany({ where: { tripId } }),
        prisma.riskAndPlanB.findMany({ where: { tripId } }),
        prisma.budgetItem.findMany({ where: { tripId } }),
        prisma.tripNote.findMany({ where: { tripId } }),
        prisma.gearItem.findMany({ where: { tripId } }),
        prisma.mapPin.findMany({ where: { tripId } }),
        prisma.wishlistItem.findMany({ where: { tripId } }),
        prisma.vaccinationRecord.findMany({ where: { tripId } }),
      ]);

    const hits: SearchHit[] = [];

    for (const s of stops) {
      if (`${s.title} ${s.location} ${s.recommendedHostelsJson} ${s.operationalWarningsJson}`.toLowerCase().includes(query)) {
        hits.push({
          id: s.id,
          kind: "Stop",
          title: s.title,
          subtitle: `${s.startDate} → ${s.endDate} (${s.nights}n)`,
          href: `/itinerary?stop=${s.slug}`,
        });
      }
    }

    for (const d of days) {
      if (`${d.title} ${d.summary} ${d.date} ${d.holidayOrClosure ?? ""}`.toLowerCase().includes(query)) {
        hits.push({
          id: d.id,
          kind: "Day",
          title: `Day ${d.dayNumber} (${d.date}): ${d.title}`,
          subtitle: d.summary,
          href: `/itinerary?view=days&day=${d.dayNumber}`,
        });
      }
    }

    for (const f of flights) {
      if (`${f.title} ${f.airline} ${f.flightNumber ?? ""} ${f.originIata} ${f.destinationIata}`.toLowerCase().includes(query)) {
        hits.push({
          id: f.id,
          kind: "Flight",
          title: f.title,
          subtitle: `${f.targetDate} · ${f.airline}`,
          href: "/flights",
        });
      }
    }

    for (const tr of transit) {
      if (`${tr.title} ${tr.operator} ${tr.departureHub} ${tr.arrivalHub} ${tr.criticalWarning ?? ""}`.toLowerCase().includes(query)) {
        hits.push({
          id: tr.id,
          kind: "Transit",
          title: tr.title,
          subtitle: `${tr.targetDate} · ${tr.localCostText}`,
          href: "/flights#transit",
        });
      }
    }

    for (const t of todos) {
      if (`${t.title} ${t.description} ${t.windowLabel}`.toLowerCase().includes(query)) {
        hits.push({
          id: t.id,
          kind: "Task",
          title: t.title,
          subtitle: `${t.windowLabel} · ${t.status}`,
          href: "/todos",
        });
      }
    }

    for (const l of links) {
      if (`${l.title} ${l.url} ${l.whenToUse}`.toLowerCase().includes(query)) {
        hits.push({
          id: l.id,
          kind: "Link",
          title: l.title,
          subtitle: l.whenToUse,
          href: "/links",
        });
      }
    }

    for (const r of risks) {
      if (`${r.title} ${r.verifiedRule} ${r.planBAction}`.toLowerCase().includes(query)) {
        hits.push({
          id: r.id,
          kind: "Risk",
          title: r.title,
          subtitle: `${r.severity} · ${r.affectedDates}`,
          href: "/risks",
        });
      }
    }

    for (const b of budget) {
      if (`${b.title} ${b.localPriceText}`.toLowerCase().includes(query)) {
        hits.push({
          id: b.id,
          kind: "Budget",
          title: b.title,
          subtitle: `${b.localPriceText} (€${b.plannedEur.toFixed(2)})`,
          href: "/budget",
        });
      }
    }

    for (const n of notes) {
      if (`${n.title} ${n.content}`.toLowerCase().includes(query)) {
        hits.push({
          id: n.id,
          kind: "Note",
          title: n.title,
          subtitle: n.content.slice(0, 90),
          href: "/",
        });
      }
    }

    for (const g of gear) {
      if (`${g.name} ${g.whyNeededNote} ${g.tripTags} ${g.retailerName ?? ""}`.toLowerCase().includes(query)) {
        hits.push({
          id: g.id,
          kind: "Gear",
          title: g.name,
          subtitle: `${g.estimatedVolumeLiters} L · ${g.estimatedWeightGrams} g · €${g.budgetPriceEur}`,
          href: "/gear",
        });
      }
    }

    for (const p of pins) {
      if (`${p.name} ${p.description} ${p.countryCode ?? ""} ${p.priceLabel ?? ""}`.toLowerCase().includes(query)) {
        hits.push({
          id: p.id,
          kind: "Map Pin",
          title: p.name,
          subtitle: `${p.countryCode ?? "Route"}${p.priceLabel ? ` · ${p.priceLabel}` : ""}${p.isOffRoute ? " · Off-route" : ""}`,
          href: `/map?pin=${p.slug}`,
        });
      }
    }

    for (const w of wishlist) {
      if (`${w.title} ${w.retailers} ${w.specNote ?? ""} ${w.priceLabel}`.toLowerCase().includes(query)) {
        hits.push({
          id: w.id,
          kind: "Wishlist",
          title: w.title,
          subtitle: `${w.priceLabel} · ${w.retailers}`,
          href: "/wishlist",
        });
      }
    }

    for (const v of vaccinations) {
      if (`${v.name} ${v.guidanceNote} ${v.clinicName ?? ""} ${v.targetWindow}`.toLowerCase().includes(query)) {
        hits.push({
          id: v.id,
          kind: "Vaccination",
          title: v.name,
          subtitle: `${v.priority} · ${v.status} · €${v.estimatedEur}`,
          href: "/vaccinations",
        });
      }
    }

    return NextResponse.json({ results: hits.slice(0, 25) });
  } catch (error: unknown) {
    console.error("GET /api/search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
