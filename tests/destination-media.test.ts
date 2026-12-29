import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getActivityMedia, getTransitMedia } from "@/lib/activity-media";
import {
  COUNTRY_THEMES,
  formatFullDate,
  formatHumanDate,
  formatHumanRange,
  getCountryTheme,
  getStopMedia,
} from "@/lib/destination-media";

const ALL_29_STOP_SLUGS = [
  { slug: "outbound-flight", cc: "TH" },
  { slug: "bangkok", cc: "TH" },
  { slug: "srt-sleeper-9", cc: "TH" },
  { slug: "chiang-mai", cc: "TH" },
  { slug: "pai", cc: "TH" },
  { slug: "chiang-mai-transit", cc: "TH" },
  { slug: "koh-phangan", cc: "TH" },
  { slug: "koh-tao", cc: "TH" },
  { slug: "hat-yai-transit", cc: "TH" },
  { slug: "penang", cc: "MY" },
  { slug: "perhentian-kecil", cc: "MY" },
  { slug: "taman-negara", cc: "MY" },
  { slug: "cameron-highlands", cc: "MY" },
  { slug: "kuala-lumpur", cc: "MY" },
  { slug: "malacca", cc: "MY" },
  { slug: "singapore", cc: "SG" },
  { slug: "yogyakarta", cc: "ID" },
  { slug: "cemoro-lawang-bromo", cc: "ID" },
  { slug: "banyuwangi-ijen", cc: "ID" },
  { slug: "bali-canggu-uluwatu", cc: "ID" },
  { slug: "bali-ubud", cc: "ID" },
  { slug: "nusa-penida", cc: "ID" },
  { slug: "gili-trawangan", cc: "ID" },
  { slug: "mount-rinjani", cc: "ID" },
  { slug: "kuta-lombok", cc: "ID" },
  { slug: "komodo-liveaboard", cc: "ID" },
  { slug: "labuan-bajo", cc: "ID" },
  { slug: "bali-farewell", cc: "ID" },
  { slug: "return-flight", cc: "ID" },
] as const;

const ALL_4_ACTIVITY_IMAGES = [
  "/images/activities/grand-palace.webp",
  "/images/activities/street-food-market.webp",
  "/images/activities/sleeper-train.webp",
  "/images/activities/scuba-diving.webp",
] as const;

describe("Destination & activity media, hex country themes, and human date formatters", () => {
  it("resolves all 29 stop slugs and 4 activity PNGs to existing local files", () => {
    for (const item of ALL_29_STOP_SLUGS) {
      const media = getStopMedia(item.slug, item.cc);
      expect(media.image.startsWith("/images/destinations/")).toBe(true);
      const diskPath = path.join(process.cwd(), "public", media.image);
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(media.tagline.length).toBeGreaterThan(5);
    }

    for (const img of ALL_4_ACTIVITY_IMAGES) {
      expect(fs.existsSync(path.join(process.cwd(), "public", img))).toBe(true);
    }
  });

  it("exposes valid hex bar/dot/border colors for all 7 countries including KH, VN, LA", () => {
    for (const code of ["TH", "MY", "SG", "ID", "KH", "VN", "LA"] as const) {
      const theme = COUNTRY_THEMES[code];
      expect(theme.barHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.dotHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.borderHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("maps iconic activities and transit legs to matching existing local PNGs", () => {
    const cases = [
      { title: "Grand Palace (last entry 15:30)", category: "SIGHT", cc: "TH", expected: "/images/activities/grand-palace.webp" },
      { title: "Chinatown street food stalls", category: "SIGHT", cc: "TH", expected: "/images/activities/street-food-market.webp" },
      { title: "SRT Special Express #9", category: "TRANSIT", cc: "TH", expected: "/images/activities/sleeper-train.webp" },
      { title: "PADI Open Water Diver Course", category: "DIVE", cc: "MY", expected: "/images/activities/scuba-diving.webp" },
      { title: "Gardens by the Bay Flower Dome", category: "SIGHT", cc: "SG", expected: "/images/destinations/singapore.webp" },
      { title: "Komodo dragon walk & Padar Island", category: "HIKE", cc: "ID", expected: "/images/destinations/komodo-rinjani.webp" },
    ];
    for (const c of cases) {
      const res = getActivityMedia({ title: c.title, category: c.category, countryCode: c.cc });
      expect(res.image).toBe(c.expected);
      expect(fs.existsSync(path.join(process.cwd(), "public", res.image))).toBe(true);
    }
    const transitImg = getTransitMedia("KAI Logawa #248C", "TRAIN", "ID");
    expect(transitImg).toBe("/images/activities/sleeper-train.webp");
  });

  it("formats ISO dates into readable human labels and resolves country themes", () => {
    expect(formatHumanDate("2027-07-06")).toBe("Jul 6");
    expect(formatFullDate("2027-09-21")).toBe("Sep 21, 2027");
    expect(formatHumanRange("2027-07-06", "2027-07-09")).toBe("Jul 6 – Jul 9");
    expect(getCountryTheme("MY").name).toBe("Malaysia");
  });
});
