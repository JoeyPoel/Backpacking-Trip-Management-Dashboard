import { exportTripPayload, getActiveTrip, listTripsWithCounts } from "@/server/services/trips";
import { AiStudioClient } from "@/components/ai-studio/AiStudioClient";

export const dynamic = "force-dynamic";

/**
 * AI Trip Studio (`/ai-studio`) Server Component providing Prompt Builder,
 * JSON Import, Non-Destructive AI Adjustment, and Saved Tours Manager.
 */
export default async function AiStudioPage() {
  const [activeTrip, allTrips] = await Promise.all([getActiveTrip(), listTripsWithCounts()]);
  const initialExported = await exportTripPayload(activeTrip.id);

  const tours = allTrips.map((t) => {
    const primaryPlan = t.plans.find((p) => p.isActive) ?? t.plans[0];
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      subtitle: t.subtitle,
      regionLabel: t.regionLabel,
      coverImage: t.coverImage,
      outboundDate: primaryPlan?.outboundDate ?? t.stages[0]?.entryDate ?? "",
      returnDepartDate:
        primaryPlan?.returnDepartDate ?? t.stages[t.stages.length - 1]?.exitDate ?? "",
      baseBudgetEur: primaryPlan?.baseBudgetEur ?? 0,
      isActive: t.isActive,
      stages: t.stages.map((s) => ({
        countryCode: s.countryCode,
        name: s.name,
        nights: s.nights,
      })),
      counts: t._count,
    };
  });

  return (
    <AiStudioClient
      activeTripId={activeTrip.id}
      tours={tours}
      initialExportJson={JSON.stringify(initialExported, null, 2)}
    />
  );
}
