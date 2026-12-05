import { prisma } from "@/lib/prisma";
import { getCalendarEvents } from "@/server/services/calendar";
import { getActiveTrip } from "@/server/services/trips";
import { CalendarClient } from "@/components/calendar/CalendarClient";

export const dynamic = "force-dynamic";

/**
 * Interactive Calendar & Google Calendar Export (`/calendar`) Server Component.
 */
export default async function CalendarPage() {
  const [activeTrip, events] = await Promise.all([
    getActiveTrip(),
    getCalendarEvents({ scope: "full" }),
  ]);

  const [stages, plans] = await Promise.all([
    prisma.countryStage.findMany({
      where: { tripId: activeTrip.id },
      orderBy: { orderIndex: "asc" },
      select: {
        countryCode: true,
        name: true,
        nights: true,
        entryDate: true,
        exitDate: true,
      },
    }),
    prisma.tripPlan.findMany({
      where: { tripId: activeTrip.id },
      orderBy: { totalNights: "desc" },
      select: {
        outboundDate: true,
        returnDepartDate: true,
        isActive: true,
      },
    }),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0];

  return (
    <CalendarClient
      trip={{
        slug: activeTrip.slug,
        title: activeTrip.title,
        outboundDate: activePlan?.outboundDate ?? stages[0]?.entryDate ?? "2027-07-05",
        returnDepartDate:
          activePlan?.returnDepartDate ?? stages[stages.length - 1]?.exitDate ?? "2027-09-22",
      }}
      stages={stages}
      events={events}
    />
  );
}
