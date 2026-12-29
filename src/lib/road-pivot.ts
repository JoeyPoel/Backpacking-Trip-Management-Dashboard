export type PivotAction = "EXTEND_CASCADE" | "EXTEND_ABSORB" | "SHORTEN" | "SKIP";

export interface PivotStopInput {
  id: string;
  orderIndex: number;
  title: string;
  startDate: string;
  endDate: string;
  nights: number;
  bookingStatus?: string;
}

export interface PivotStopUpdate {
  id: string;
  startDate: string;
  endDate: string;
  nights: number;
  bookingStatus?: "SKIPPED";
}

export interface PivotDayShift {
  fromDate: string;
  toDate: string;
}

export interface PivotResult {
  stopUpdates: PivotStopUpdate[];
  dayShifts: PivotDayShift[];
  summary: string;
  affectedCount: number;
}

export interface PivotFlightInput {
  id: string;
  title: string;
  scope: string;
  targetDate: string;
  originIata: string;
  destinationIata: string;
  bookingStatus?: string;
}

/**
 * Adds a signed integer number of calendar days to an ISO `YYYY-MM-DD` date string in UTC.
 */
export function addIsoDays(iso: string, delta: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) {
    throw new Error(`Invalid ISO date string: "${iso}"`);
  }
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

/**
 * Builds an inclusive list of ISO date strings `[startIso, endIso)`.
 */
function listDatesBetween(startIso: string, endIso: string): string[] {
  const dates: string[] = [];
  let cur = startIso;
  let guard = 0;
  while (cur < endIso && guard < 400) {
    dates.push(cur);
    cur = addIsoDays(cur, 1);
    guard += 1;
  }
  return dates;
}

/**
 * Computes the stop and day date updates for an on-the-road itinerary pivot
 * (`EXTEND_CASCADE`, `EXTEND_ABSORB`, `SHORTEN`, or `SKIP`) without mutating inputs.
 */
export function computeStopPivot(
  stops: PivotStopInput[],
  targetStopId: string,
  action: PivotAction,
  days = 1,
): PivotResult {
  const ordered = [...stops].sort((a, b) => a.orderIndex - b.orderIndex);
  const targetIdx = ordered.findIndex((s) => s.id === targetStopId);
  if (targetIdx === -1) {
    throw new Error(`Stop "${targetStopId}" not found in active trip.`);
  }

  const target = ordered[targetIdx]!;
  const safeDays = Math.max(1, Math.min(7, Math.floor(days)));
  const stopUpdates: PivotStopUpdate[] = [];
  const dayShifts: PivotDayShift[] = [];

  if (action === "EXTEND_CASCADE") {
    stopUpdates.push({
      id: target.id,
      startDate: target.startDate,
      endDate: addIsoDays(target.endDate, safeDays),
      nights: target.nights + safeDays,
    });

    const downstream = ordered.slice(targetIdx + 1);
    for (const s of downstream) {
      stopUpdates.push({
        id: s.id,
        startDate: addIsoDays(s.startDate, safeDays),
        endDate: addIsoDays(s.endDate, safeDays),
        nights: s.nights,
      });
    }

    if (downstream.length > 0) {
      const lastEnd = ordered[ordered.length - 1]!.endDate;
      for (const d of listDatesBetween(target.endDate, lastEnd)) {
        dayShifts.push({ fromDate: d, toDate: addIsoDays(d, safeDays) });
      }
      // Shift from tail backward so unique `(tripId, date)` never collides
      dayShifts.reverse();
    }

    return {
      stopUpdates,
      dayShifts,
      affectedCount: stopUpdates.length,
      summary: `Extended "${target.title}" by +${safeDays}n and pushed ${downstream.length} later stop${downstream.length === 1 ? "" : "s"} forward.`,
    };
  }

  if (action === "EXTEND_ABSORB") {
    const donorIdx = ordered.findIndex(
      (s, idx) =>
        idx > targetIdx &&
        s.bookingStatus !== "SKIPPED" &&
        s.nights >= safeDays + 1,
    );
    if (donorIdx === -1) {
      throw new Error(
        `No later stop has at least ${safeDays + 1} nights left to absorb +${safeDays}n. Use "Push Rest" instead.`,
      );
    }

    const donor = ordered[donorIdx]!;
    stopUpdates.push({
      id: target.id,
      startDate: target.startDate,
      endDate: addIsoDays(target.endDate, safeDays),
      nights: target.nights + safeDays,
    });

    for (let i = targetIdx + 1; i < donorIdx; i += 1) {
      const mid = ordered[i]!;
      stopUpdates.push({
        id: mid.id,
        startDate: addIsoDays(mid.startDate, safeDays),
        endDate: addIsoDays(mid.endDate, safeDays),
        nights: mid.nights,
      });
    }

    stopUpdates.push({
      id: donor.id,
      startDate: addIsoDays(donor.startDate, safeDays),
      endDate: donor.endDate,
      nights: donor.nights - safeDays,
    });

    for (const d of listDatesBetween(target.endDate, donor.startDate)) {
      dayShifts.push({ fromDate: d, toDate: addIsoDays(d, safeDays) });
    }
    dayShifts.reverse();

    return {
      stopUpdates,
      dayShifts,
      affectedCount: stopUpdates.length,
      summary: `Added +${safeDays}n to "${target.title}" by trimming ${safeDays}n from "${donor.title}". Later flights stay locked.`,
    };
  }

  if (action === "SHORTEN") {
    if (target.nights < safeDays + 1) {
      throw new Error(
        `"${target.title}" only has ${target.nights} night${target.nights === 1 ? "" : "s"}. Use "Skip Stop" to remove it.`,
      );
    }

    stopUpdates.push({
      id: target.id,
      startDate: target.startDate,
      endDate: addIsoDays(target.endDate, -safeDays),
      nights: target.nights - safeDays,
    });

    const downstream = ordered.slice(targetIdx + 1);
    for (const s of downstream) {
      stopUpdates.push({
        id: s.id,
        startDate: addIsoDays(s.startDate, -safeDays),
        endDate: addIsoDays(s.endDate, -safeDays),
        nights: s.nights,
      });
    }

    if (downstream.length > 0) {
      const lastEnd = ordered[ordered.length - 1]!.endDate;
      for (const d of listDatesBetween(target.endDate, lastEnd)) {
        dayShifts.push({ fromDate: d, toDate: addIsoDays(d, -safeDays) });
      }
    }

    return {
      stopUpdates,
      dayShifts,
      affectedCount: stopUpdates.length,
      summary: `Shortened "${target.title}" by -${safeDays}n and pulled ${downstream.length} later stop${downstream.length === 1 ? "" : "s"} earlier.`,
    };
  }

  // SKIP
  const pullDays = Math.max(0, target.nights);
  stopUpdates.push({
    id: target.id,
    startDate: target.startDate,
    endDate: target.startDate,
    nights: 0,
    bookingStatus: "SKIPPED",
  });

  const downstream = ordered.slice(targetIdx + 1);
  if (pullDays > 0) {
    for (const s of downstream) {
      stopUpdates.push({
        id: s.id,
        startDate: addIsoDays(s.startDate, -pullDays),
        endDate: addIsoDays(s.endDate, -pullDays),
        nights: s.nights,
      });
    }

    if (downstream.length > 0) {
      const lastEnd = ordered[ordered.length - 1]!.endDate;
      for (const d of listDatesBetween(target.endDate, lastEnd)) {
        dayShifts.push({ fromDate: d, toDate: addIsoDays(d, -pullDays) });
      }
    }
  }

  return {
    stopUpdates,
    dayShifts,
    affectedCount: stopUpdates.length,
    summary:
      pullDays > 0
        ? `Skipped "${target.title}" and pulled ${downstream.length} later stop${downstream.length === 1 ? "" : "s"} earlier by ${pullDays}d.`
        : `Marked "${target.title}" as skipped.`,
  };
}

/**
 * Returns the earliest upcoming core or intercontinental flight affected if a stop cascades forward by `deltaDays`.
 */
export function findNextLockedFlightCollision(
  flights: PivotFlightInput[],
  targetEndDate: string,
  deltaDays = 1,
): PivotFlightInput | null {
  if (deltaDays <= 0) return null;
  const upcoming = flights
    .filter(
      (f) =>
        f.bookingStatus !== "SKIPPED" &&
        (f.scope === "REGIONAL_CORE" || f.scope === "INTERCONTINENTAL_OPTION") &&
        f.targetDate >= targetEndDate,
    )
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  return upcoming[0] ?? null;
}
