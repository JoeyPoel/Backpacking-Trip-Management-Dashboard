import type { PrismaClient, WeatherRainLevel } from "@prisma/client";

const WEATHER_SEGMENTS: Array<{
  slug: string;
  orderIndex: number;
  regionLabel: string;
  dateRangeLabel: string;
  countryCode: string;
  tempLowC: number;
  tempHighC: number;
  dawnNote?: string;
  sunHoursText: string;
  rainLevel: WeatherRainLevel;
  rainSummary: string;
  isCheckpoint?: boolean;
  checkpointAction?: string;
}> = [
  { slug: "wx-bkk-kanchanaburi", orderIndex: 1, regionLabel: "Bangkok & Kanchanaburi", dateRangeLabel: "Jul 6–11", countryCode: "TH", tempLowC: 25, tempHighC: 33, sunHoursText: "6–7 hrs/day", rainLevel: "MEDIUM", rainSummary: "Medium — brief afternoon bursts" },
  { slug: "wx-khao-sok", orderIndex: 2, regionLabel: "Khao Sok (Nam Talu Closed)", dateRangeLabel: "Jul 11–14", countryCode: "TH", tempLowC: 24, tempHighC: 31, sunHoursText: "4–5 hrs/day", rainLevel: "HIGH", rainSummary: "High — lush jungle rain; Coral Cave only (Nam Talu closed Jun 1–Nov 30)" },
  { slug: "wx-koh-tao-phangan", orderIndex: 3, regionLabel: "Koh Tao & Koh Phangan", dateRangeLabel: "Jul 14–22", countryCode: "TH", tempLowC: 25, tempHighC: 32, sunHoursText: "6–8 hrs/day", rainLevel: "LOW_MED", rainSummary: "Low–Med — dry Gulf rain shadow, calm sea" },
  { slug: "wx-andaman-coast", orderIndex: 4, regionLabel: "Krabi, Railay/Tonsai & Phi Phi", dateRangeLabel: "Jul 22–29", countryCode: "TH", tempLowC: 25, tempHighC: 31, sunHoursText: "5–6 hrs/day", rainLevel: "HIGH", rainSummary: "High — July monsoon bursts; large ferry & Krabi Town mainland buffer", isCheckpoint: true, checkpointAction: "Skip DWS if July swell rough; Blue Pool closed May–Oct; Maya Bay closes Aug 1–Sep 30." },
  { slug: "wx-singapore", orderIndex: 5, regionLabel: "Singapore (Stay + Aug 29 Transit)", dateRangeLabel: "Jul 29–Aug 1", countryCode: "SG", tempLowC: 25, tempHighC: 31, sunHoursText: "6–8 hrs/day", rainLevel: "MEDIUM", rainSummary: "Medium — short tropical showers" },
  { slug: "wx-java", orderIndex: 6, regionLabel: "Java: Yogya, Tumpak Sewu, Bromo & Ijen", dateRangeLabel: "Aug 1–8", countryCode: "ID", tempLowC: 22, tempHighC: 30, dawnNote: "2–5°C dawn on Bromo", sunHoursText: "8–9 hrs/day", rainLevel: "VERY_LOW", rainSummary: "Very Low — peak dry season" },
  { slug: "wx-bali-penida-gili", orderIndex: 7, regionLabel: "Uluwatu, Ubud, East Bali, Penida & Gilis", dateRangeLabel: "Aug 8–20", countryCode: "ID", tempLowC: 22, tempHighC: 30, sunHoursText: "8–10 hrs/day", rainLevel: "VERY_LOW", rainSummary: "Very Low — driest month; check BMKG Lombok Strait swell for Penida boat" },
  { slug: "wx-lombok-komodo", orderIndex: 8, regionLabel: "Rinjani, Senggigi, Komodo & Labuan Bajo", dateRangeLabel: "Aug 20–29", countryCode: "ID", tempLowC: 23, tempHighC: 30, dawnNote: "1.6–5°C Rinjani summit", sunHoursText: "~9 hrs/day", rainLevel: "ALMOST_NONE", rainSummary: "Almost None — bone dry; 41h sea/volcanic-ash buffer in Labuan Bajo" },
  { slug: "wx-cambodia-hcmc", orderIndex: 9, regionLabel: "Cambodia & Ho Chi Minh City", dateRangeLabel: "Aug 30–Sep 6", countryCode: "KH", tempLowC: 24, tempHighC: 32, sunHoursText: "5–9 hrs/day", rainLevel: "HIGH", rainSummary: "High — sunny mornings, heavy PM burst" },
  { slug: "wx-da-lat", orderIndex: 10, regionLabel: "Da Lat (Weather Checkpoint)", dateRangeLabel: "Sep 6–8", countryCode: "VN", tempLowC: 17, tempHighC: 24, sunHoursText: "~5 hrs/day", rainLevel: "HIGH", rainSummary: "High — cool pine highlands", isCheckpoint: true, checkpointAction: "Check Central Vietnam storm radar — if severe typhoons hit Hoi An, fly DLI → HAN!" },
  { slug: "wx-central-vietnam", orderIndex: 11, regionLabel: "Hoi An & Phong Nha (3d Earlier!)", dateRangeLabel: "Sep 8–13", countryCode: "VN", tempLowC: 24, tempHighC: 32, sunHoursText: "5–6 hrs/day", rainLevel: "STORM_RISK", rainSummary: "High — shifted earlier ahead of mid-Sep flood peaks", isCheckpoint: true, checkpointAction: "Skip sleeper bus & fly DLI → HAN if severe storm hits Hoi An." },
  { slug: "wx-north-vietnam-ha-giang", orderIndex: 12, regionLabel: "Ninh Binh, Cat Ba, Hanoi & Ha Giang", dateRangeLabel: "Sep 13–25", countryCode: "VN", tempLowC: 18, tempHighC: 30, sunHoursText: "6–7 hrs/day", rainLevel: "LOW_MED", rainSummary: "Low–Med — Mid-Autumn Sep 15; monitor late-Sep Ha Giang rain/landslide forecasts" },
  { slug: "wx-north-laos-thailand", orderIndex: 13, regionLabel: "North Laos, Chiang Rai, Pai & Chiang Mai", dateRangeLabel: "Sep 25–Oct 11", countryCode: "LA", tempLowC: 18, tempHighC: 31, sunHoursText: "7–9 hrs/day", rainLevel: "LOW_MED", rainSummary: "Low–Med — drying fast, pleasant mountain evenings" },
  { slug: "wx-ayutthaya-bangkok", orderIndex: 14, regionLabel: "Ayutthaya & Bangkok Finale", dateRangeLabel: "Oct 11–14", countryCode: "TH", tempLowC: 24, tempHighC: 32, sunHoursText: "~6 hrs/day", rainLevel: "MED_HIGH", rainSummary: "Med–High — check October Chao Phraya flood alerts before Ayutthaya stop" },
];

/**
 * Seeds all 14 weather windows aligned to the Final Adjusted 100-Night Solo Plan.
 */
export async function seedWeather(prisma: PrismaClient, tripId: string): Promise<void> {
  for (const w of WEATHER_SEGMENTS) {
    await prisma.weatherSegment.upsert({
      where: { slug: w.slug },
      create: {
        tripId,
        slug: w.slug,
        orderIndex: w.orderIndex,
        regionLabel: w.regionLabel,
        dateRangeLabel: w.dateRangeLabel,
        countryCode: w.countryCode,
        tempLowC: w.tempLowC,
        tempHighC: w.tempHighC,
        dawnNote: w.dawnNote ?? null,
        sunHoursText: w.sunHoursText,
        rainLevel: w.rainLevel,
        rainSummary: w.rainSummary,
        isCheckpoint: w.isCheckpoint ?? false,
        checkpointAction: w.checkpointAction ?? null,
      },
      update: {
        orderIndex: w.orderIndex,
        regionLabel: w.regionLabel,
        dateRangeLabel: w.dateRangeLabel,
        countryCode: w.countryCode,
        tempLowC: w.tempLowC,
        tempHighC: w.tempHighC,
        dawnNote: w.dawnNote ?? null,
        sunHoursText: w.sunHoursText,
        rainLevel: w.rainLevel,
        rainSummary: w.rainSummary,
        isCheckpoint: w.isCheckpoint ?? false,
        checkpointAction: w.checkpointAction ?? null,
      },
    });
  }
}
