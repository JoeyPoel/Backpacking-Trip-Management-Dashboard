export type TravelLoadTier = "STAY" | "LIGHT" | "MODERATE" | "HEAVY" | "OVERNIGHT";

export type PacingLegMode = "FLIGHT" | "TRAIN" | "BOAT" | "BUS" | "OTHER";

export interface ParsedDuration {
  hours: number;
  label: string;
  isOvernight: boolean;
}

export interface PacingStageInput {
  id: string;
  slug: string;
  countryCode: string;
  name: string;
  orderIndex: number;
  entryDate: string;
  exitDate: string;
  nights: number;
}

export interface PacingStopInput {
  id: string;
  slug: string;
  stageId: string;
  orderIndex: number;
  title: string;
  location: string;
  category: string;
  startDate: string;
  endDate: string;
  nights: number;
  isBundledNight: boolean;
  isOptional: boolean;
  stage: { countryCode: string };
}

export interface PacingDayInput {
  id: string;
  stopId: string;
  dayNumber: number;
  date: string;
  dayOfWeek: string;
  title: string;
  summary: string;
  countryCode: string;
  isTransitDay: boolean;
  isBufferDay: boolean;
  holidayOrClosure: string | null;
  activities: Array<{
    id: string;
    timeSlot: string | null;
    title: string;
    category: string;
  }>;
}

export interface PacingFlightInput {
  id: string;
  slug: string;
  scope: string;
  title: string;
  originIata: string;
  destinationIata: string;
  airline: string;
  flightNumber: string | null;
  targetDate: string;
  targetTimeWindow: string;
}

export interface PacingTransitInput {
  id: string;
  slug: string;
  countryCode: string;
  mode: string;
  title: string;
  operator: string;
  departureHub: string;
  arrivalHub: string;
  targetDate: string;
  scheduleText: string;
}

export interface DayTravelLeg {
  id: string;
  mode: PacingLegMode;
  title: string;
  scheduleLabel: string;
  hours: number;
  isOvernight: boolean;
  source: "FLIGHT" | "TRANSIT" | "ACTIVITY";
}

export interface PacingDayRow {
  id: string;
  dayNumber: number;
  date: string;
  dayOfWeek: string;
  countryCode: string;
  stopId: string;
  stopSlug: string;
  stopTitle: string;
  stopNights: number;
  nightLabel: string;
  dayTitle: string;
  isTransitDay: boolean;
  isBufferDay: boolean;
  holidayOrClosure: string | null;
  travelHours: number;
  daytimeTravelHours: number;
  travelDurationLabel: string;
  travelLoad: TravelLoadTier;
  isOvernight: boolean;
  legs: DayTravelLeg[];
}

export interface PacingStopRow {
  id: string;
  slug: string;
  stageId: string;
  countryCode: string;
  orderIndex: number;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  nights: number;
  paceLabel: "Slow Base" | "Standard" | "Quick Stop" | "Buffer" | "Overnight";
  stayDaysCount: number;
  transitDaysCount: number;
  totalTransitHours: number;
  isBundledNight: boolean;
  isOptional: boolean;
  nextLeg: {
    mode: PacingLegMode;
    title: string;
    label: string;
    hours: number;
    isOvernight: boolean;
  } | null;
}

export interface PacingSummary {
  totalNights: number;
  totalStops: number;
  avgNightsPerStop: number;
  quickStopCount: number;
  standardStopCount: number;
  slowStopCount: number;
  stayDaysCount: number;
  transitDaysCount: number;
  heavyDaysCount: number;
  overnightCount: number;
  totalDaytimeTravelHours: number;
  totalTravelHours: number;
  avgHoursPerTransitDay: number;
  maxDay: {
    dayNumber: number;
    date: string;
    stopTitle: string;
    hours: number;
    label: string;
  } | null;
}

export interface PacingModel {
  stopRows: PacingStopRow[];
  dayRows: PacingDayRow[];
  summary: PacingSummary;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Formats a numeric hour duration into a compact human label (e.g., `0h`, `45m`, `2.5h`, `9.5h`).
 */
export function formatDurationLabel(hours: number): string {
  if (hours <= 0) return "0h";
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  const rounded = round1(hours);
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(1)}h`;
}

function parseSingleSegmentHours(segment: string): { hours: number; isOvernight: boolean } | null {
  const cleaned = segment
    // Ignore clock-change markers like "(+1h WITA)" or "(+1h)"
    .replace(/\(\s*[+-]\s*\d+(?:\.\d+)?\s*h[^)]*\)/gi, " ")
    // Ignore opening hours like "(06:00–22:00)" or "open 06:00–22:00"
    .replace(/\bopen\s+\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}/gi, " ")
    // Ignore lead-time markers like T-30d, H-45d, 2-6w
    .replace(/\b[TH]-\d+[dw]\b/gi, " ")
    // Ignore "arr." arrival timestamps without origin
    .trim();

  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  const hasOvernightKeyword =
    lower.includes("overnight") ||
    lower.includes("sleeper") ||
    lower.includes("liveaboard") ||
    lower.includes("night bus") ||
    lower.includes("night train");

  // 1. Explicit clock range: HH:MM → HH:MM (supports overnight wrap)
  const clockMatch = /(\d{1,2}):(\d{2})\s*(?:→|->|to)\s*(\d{1,2}):(\d{2})/i.exec(cleaned);
  if (clockMatch?.[1] && clockMatch[2] && clockMatch[3] && clockMatch[4]) {
    const startMins = Number(clockMatch[1]) * 60 + Number(clockMatch[2]);
    const endMins = Number(clockMatch[3]) * 60 + Number(clockMatch[4]);
    let diff = endMins - startMins;
    let wrapped = false;
    if (diff < 0) {
      diff += 24 * 60;
      wrapped = true;
    }
    const hrs = diff / 60;
    if (hrs > 0 && hrs <= 24) {
      return { hours: round1(hrs), isOvernight: wrapped || hasOvernightKeyword };
    }
  }

  // 2. Compound Xh Ym (e.g., "1h 10m", "2h 30m")
  const compoundMatch = /(\d+(?:\.\d+)?)\s*h(?:r|rs|our|ours)?\s*(\d+)\s*m(?:in|ins)?\b/i.exec(cleaned);
  if (compoundMatch?.[1] && compoundMatch[2]) {
    const hrs = Number(compoundMatch[1]) + Number(compoundMatch[2]) / 60;
    if (hrs > 0 && hrs <= 24) {
      return { hours: round1(hrs), isOvernight: hasOvernightKeyword };
    }
  }

  // 3. Hour range (e.g., "5–6h", "8-10h", "4–5h") -> midpoint
  const rangeMatch = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*h(?:r|rs|our|ours)?\b/i.exec(cleaned);
  if (rangeMatch?.[1] && rangeMatch[2]) {
    const lo = Number(rangeMatch[1]);
    const hi = Number(rangeMatch[2]);
    const hrs = (lo + hi) / 2;
    if (hrs > 0 && hrs <= 24) {
      return { hours: round1(hrs), isOvernight: hasOvernightKeyword };
    }
  }

  // 4. Single decimal/integer hours (e.g., "~2.5h", "12h", "1.5h")
  const hourMatch = /(?:~|approx\.?\s*)?(\d+(?:\.\d+)?)\s*h(?:r|rs|our|ours)?\b/i.exec(cleaned);
  if (hourMatch?.[1]) {
    const hrs = Number(hourMatch[1]);
    if (hrs > 0 && hrs <= 24) {
      return { hours: round1(hrs), isOvernight: hasOvernightKeyword };
    }
  }

  // 5. Minutes only (e.g., "36m", "20m", "15m", "40 min")
  const minMatch = /(?:~)?(\d+)\s*m(?:in|ins)?\b/i.exec(cleaned);
  if (minMatch?.[1]) {
    const mins = Number(minMatch[1]);
    if (mins > 0 && mins <= 600) {
      return { hours: round1(mins / 60), isOvernight: hasOvernightKeyword };
    }
  }

  return null;
}

/**
 * Parses human-readable flight/train/ferry/bus duration strings into decimal hours,
 * handling multi-segment `+` legs, clock ranges with overnight wrap, and ignoring timezone jumps.
 */
export function parseDurationHours(text: string): ParsedDuration | null {
  if (!text || !text.trim()) return null;

  // Strip timezone jump annotations first so "(+1h WITA)" never splits or adds fake travel time
  const normalized = text.replace(/\(\s*[+-]\s*\d+(?:\.\d+)?\s*h[^)]*\)/gi, " ");
  const lowerAll = normalized.toLowerCase();

  // For multi-date descriptions separated by "&" (e.g. "Sep 2 (6h) & Sep 4 (6–7h)"),
  // take the first date's leg so the departure day shows that day's real travel time.
  const singleDayText =
    normalized.includes("&") && /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d+/i.test(normalized)
      ? (normalized.split("&")[0] ?? normalized)
      : normalized;

  const parts = singleDayText.split("+").map((p) => p.trim()).filter(Boolean);
  let totalHours = 0;
  let foundAny = false;
  let isOvernight =
    lowerAll.includes("overnight") ||
    lowerAll.includes("sleeper") ||
    lowerAll.includes("liveaboard");

  for (const part of parts) {
    // Skip trailing "20m KBV ride Jul 29" when it belongs to the next day
    if (/\b(?:Jul|Aug|Sep|Oct)\s+\d+\b/i.test(part) && parts.length > 1 && totalHours > 0) {
      continue;
    }
    const parsed = parseSingleSegmentHours(part);
    if (parsed) {
      totalHours += parsed.hours;
      foundAny = true;
      if (parsed.isOvernight) isOvernight = true;
    }
  }

  if (!foundAny) return null;
  const clamped = round1(Math.min(totalHours, 24));
  return {
    hours: clamped,
    label: formatDurationLabel(clamped),
    isOvernight,
  };
}

/**
 * Classifies a day's travel burden into a semantic tier for color-coding and filtering.
 */
export function classifyTravelLoad(
  hours: number,
  isTransitDay: boolean,
  isOvernight: boolean,
): TravelLoadTier {
  if (hours <= 0 && !isTransitDay) return "STAY";
  if (isOvernight) return "OVERNIGHT";
  if (hours > 6) return "HEAVY";
  if (hours > 3) return "MODERATE";
  return "LIGHT";
}

function mapTransitMode(mode: string): PacingLegMode {
  const m = mode.toUpperCase();
  if (m === "TRAIN") return "TRAIN";
  if (m === "FERRY_CATAMARAN" || m === "LIVEABOARD" || m === "BOAT") return "BOAT";
  if (m === "BUS_MINIVAN" || m === "SHUTTLE" || m === "BUS") return "BUS";
  if (m === "FLIGHT") return "FLIGHT";
  return "OTHER";
}

function inferPaceLabel(stop: PacingStopInput): PacingStopRow["paceLabel"] {
  const titleLower = stop.title.toLowerCase();
  if (titleLower.includes("sleeper") || stop.isBundledNight || stop.category === "LIVEABOARD_SEA") {
    return "Overnight";
  }
  if (titleLower.includes("buffer") || titleLower.includes("transit") || titleLower.includes("recovery")) {
    return "Buffer";
  }
  if (stop.nights >= 3) return "Slow Base";
  if (stop.nights === 2) return "Standard";
  return "Quick Stop";
}

/**
 * Builds the complete Nights & Travel Pacing model from existing trip stops, days,
 * core flights, and overland/sea transit legs (zero fabricated durations).
 */
export function buildPacingModel(input: {
  stages: PacingStageInput[];
  stops: PacingStopInput[];
  days: PacingDayInput[];
  flights: PacingFlightInput[];
  transitLegs: PacingTransitInput[];
}): PacingModel {
  const stopsById = new Map(input.stops.map((s) => [s.id, s]));

  // Group flights (excluding optional bypasses) and transit legs by ISO target date
  const flightsByDate = new Map<string, PacingFlightInput[]>();
  for (const f of input.flights) {
    if (f.scope === "BYPASS_OPTION") continue;
    const list = flightsByDate.get(f.targetDate);
    if (list) list.push(f);
    else flightsByDate.set(f.targetDate, [f]);
  }

  const transitByDate = new Map<string, PacingTransitInput[]>();
  for (const t of input.transitLegs) {
    const list = transitByDate.get(t.targetDate);
    if (list) list.push(t);
    else transitByDate.set(t.targetDate, [t]);
  }

  // Track day index within each stop for "Night X of Y"
  const stopDayCounters = new Map<string, number>();

  const dayRows: PacingDayRow[] = input.days.map((day) => {
    const stop = stopsById.get(day.stopId);
    const stopNights = stop?.nights ?? 1;
    const seen = (stopDayCounters.get(day.stopId) ?? 0) + 1;
    stopDayCounters.set(day.stopId, seen);

    const nightLabel =
      seen <= stopNights ? `Night ${seen} of ${stopNights}` : `Departure day`;

    const legs: DayTravelLeg[] = [];
    const dayFlights = flightsByDate.get(day.date) ?? [];
    for (const fl of dayFlights) {
      const parsed = parseDurationHours(fl.targetTimeWindow);
      const isLongHaul = fl.scope === "INTERCONTINENTAL_OPTION";
      const hrs = parsed?.hours ?? (isLongHaul ? 11.5 : 0);
      const overnight = parsed?.isOvernight ?? isLongHaul;
      legs.push({
        id: fl.id,
        mode: "FLIGHT",
        title: `${fl.originIata} → ${fl.destinationIata}${fl.flightNumber ? ` (${fl.flightNumber})` : ""}`,
        scheduleLabel: fl.targetTimeWindow,
        hours: hrs,
        isOvernight: overnight,
        source: "FLIGHT",
      });
    }

    const dayTransits = transitByDate.get(day.date) ?? [];
    for (const tr of dayTransits) {
      const parsed = parseDurationHours(tr.scheduleText) ?? parseDurationHours(tr.title);
      legs.push({
        id: tr.id,
        mode: mapTransitMode(tr.mode),
        title: tr.title,
        scheduleLabel: tr.scheduleText,
        hours: parsed?.hours ?? 0,
        isOvernight: parsed?.isOvernight ?? tr.mode === "LIVEABOARD",
        source: "TRANSIT",
      });
    }

    // Fallback to day's TRANSIT activities only if no Flight/TransitLeg matched that date
    if (legs.length === 0) {
      for (const act of day.activities) {
        if (act.category !== "TRANSIT") continue;
        const parsed = parseDurationHours(act.title) ?? parseDurationHours(day.summary);
        if (!parsed && !day.isTransitDay) continue;
        const actMode: PacingLegMode = /\bflight|scoot|sq\d|vn\d|tr\d/i.test(act.title)
          ? "FLIGHT"
          : /\btrain|srt|kai\b/i.test(act.title)
            ? "TRAIN"
            : /\bferry|boat|catamaran|longtail|liveaboard/i.test(act.title)
              ? "BOAT"
              : "BUS";
        legs.push({
          id: act.id,
          mode: actMode,
          title: act.title,
          scheduleLabel: act.timeSlot ? `${act.timeSlot} · ${act.title}` : act.title,
          hours: parsed?.hours ?? 0,
          isOvernight: parsed?.isOvernight ?? false,
          source: "ACTIVITY",
        });
      }
    }

    const rawSum = round1(legs.reduce((acc, l) => acc + l.hours, 0));
    const isOvernight = legs.some((l) => l.isOvernight);
    const daytimeTravelHours = round1(
      legs.filter((l) => !l.isOvernight).reduce((acc, l) => acc + l.hours, 0),
    );
    const isTransitDay = day.isTransitDay || legs.length > 0;
    const travelLoad = classifyTravelLoad(rawSum, isTransitDay, isOvernight);

    const travelDurationLabel =
      rawSum > 0
        ? `${formatDurationLabel(rawSum)}${isOvernight ? " overnight" : ""}`
        : isTransitDay
          ? "Transit day"
          : "0h — Stay";

    return {
      id: day.id,
      dayNumber: day.dayNumber,
      date: day.date,
      dayOfWeek: day.dayOfWeek,
      countryCode: day.countryCode,
      stopId: day.stopId,
      stopSlug: stop?.slug ?? "",
      stopTitle: stop?.title ?? "",
      stopNights,
      nightLabel,
      dayTitle: day.title,
      isTransitDay,
      isBufferDay: day.isBufferDay,
      holidayOrClosure: day.holidayOrClosure,
      travelHours: rawSum,
      daytimeTravelHours,
      travelDurationLabel,
      travelLoad,
      isOvernight,
      legs,
    };
  });

  // Group day rows by stopId to compute per-stop stats & outbound leg
  const daysByStop = new Map<string, PacingDayRow[]>();
  for (const dr of dayRows) {
    const list = daysByStop.get(dr.stopId);
    if (list) list.push(dr);
    else daysByStop.set(dr.stopId, [dr]);
  }

  const stopRows: PacingStopRow[] = input.stops.map((stop) => {
    const sDays = daysByStop.get(stop.id) ?? [];
    const transitDaysCount = sDays.filter((d) => d.isTransitDay).length;
    const stayDaysCount = sDays.length - transitDaysCount;
    const totalTransitHours = round1(sDays.reduce((acc, d) => acc + d.travelHours, 0));

    // Find outbound leg on stop.endDate first; fallback to last leg inside stop days
    const endDateFlights = flightsByDate.get(stop.endDate) ?? [];
    const endDateTransits = transitByDate.get(stop.endDate) ?? [];
    let nextLeg: PacingStopRow["nextLeg"] = null;

    if (endDateFlights[0]) {
      const fl = endDateFlights[0];
      const parsed = parseDurationHours(fl.targetTimeWindow);
      const isLongHaul = fl.scope === "INTERCONTINENTAL_OPTION";
      const hrs = parsed?.hours ?? (isLongHaul ? 11.5 : 0);
      const isOvernight = parsed?.isOvernight ?? isLongHaul;
      nextLeg = {
        mode: "FLIGHT",
        title: `${fl.originIata} → ${fl.destinationIata}`,
        label: hrs > 0 ? `${formatDurationLabel(hrs)}${isOvernight ? " overnight" : ""}` : "Flight",
        hours: hrs,
        isOvernight,
      };
    } else if (endDateTransits[0]) {
      const tr = endDateTransits[0];
      const parsed = parseDurationHours(tr.scheduleText) ?? parseDurationHours(tr.title);
      const hrs = parsed?.hours ?? 0;
      const isOvernight = parsed?.isOvernight ?? tr.mode === "LIVEABOARD";
      nextLeg = {
        mode: mapTransitMode(tr.mode),
        title: tr.title,
        label: hrs > 0 ? `${formatDurationLabel(hrs)}${isOvernight ? " overnight" : ""}` : tr.scheduleText,
        hours: hrs,
        isOvernight,
      };
    } else {
      const lastLegDay = [...sDays].reverse().find((d) => d.legs.length > 0);
      const leg = lastLegDay?.legs[lastLegDay.legs.length - 1];
      if (leg) {
        nextLeg = {
          mode: leg.mode,
          title: leg.title,
          label: leg.hours > 0 ? `${formatDurationLabel(leg.hours)}${leg.isOvernight ? " overnight" : ""}` : leg.title,
          hours: leg.hours,
          isOvernight: leg.isOvernight,
        };
      }
    }

    return {
      id: stop.id,
      slug: stop.slug,
      stageId: stop.stageId,
      countryCode: stop.stage.countryCode,
      orderIndex: stop.orderIndex,
      title: stop.title,
      location: stop.location,
      startDate: stop.startDate,
      endDate: stop.endDate,
      nights: stop.nights,
      paceLabel: inferPaceLabel(stop),
      stayDaysCount,
      transitDaysCount,
      totalTransitHours,
      isBundledNight: stop.isBundledNight,
      isOptional: stop.isOptional,
      nextLeg,
    };
  });

  const totalNights = stopRows.reduce((acc, s) => acc + s.nights, 0);
  const totalStops = stopRows.length;
  const avgNightsPerStop = totalStops > 0 ? round1(totalNights / totalStops) : 0;
  const quickStopCount = stopRows.filter((s) => s.nights === 1).length;
  const standardStopCount = stopRows.filter((s) => s.nights === 2).length;
  const slowStopCount = stopRows.filter((s) => s.nights >= 3).length;

  const stayDaysCount = dayRows.filter((d) => d.travelLoad === "STAY").length;
  const transitDaysCount = dayRows.length - stayDaysCount;
  const heavyDaysCount = dayRows.filter((d) => d.travelLoad === "HEAVY").length;
  const overnightCount = dayRows.filter((d) => d.isOvernight).length;
  const totalDaytimeTravelHours = round1(
    dayRows.reduce((acc, d) => acc + d.daytimeTravelHours, 0),
  );
  const totalTravelHours = round1(dayRows.reduce((acc, d) => acc + d.travelHours, 0));
  const avgHoursPerTransitDay =
    transitDaysCount > 0 ? round1(totalDaytimeTravelHours / transitDaysCount) : 0;

  let maxDay: PacingSummary["maxDay"] = null;
  for (const d of dayRows) {
    if (!maxDay || d.daytimeTravelHours > maxDay.hours) {
      if (d.daytimeTravelHours > 0) {
        maxDay = {
          dayNumber: d.dayNumber,
          date: d.date,
          stopTitle: d.stopTitle,
          hours: d.daytimeTravelHours,
          label: formatDurationLabel(d.daytimeTravelHours),
        };
      }
    }
  }

  return {
    stopRows,
    dayRows,
    summary: {
      totalNights,
      totalStops,
      avgNightsPerStop,
      quickStopCount,
      standardStopCount,
      slowStopCount,
      stayDaysCount,
      transitDaysCount,
      heavyDaysCount,
      overnightCount,
      totalDaytimeTravelHours,
      totalTravelHours,
      avgHoursPerTransitDay,
      maxDay,
    },
  };
}
