import type { PrismaClient } from "@prisma/client";

/**
 * Seeds pinned operational & strategy notes from the SEA 2027 Solo Master Trip Plan.
 */
export async function seedNotes(prisma: PrismaClient, tripId: string): Promise<void> {
  const notes = [
    {
      slug: "note-dutch-aanvullende",
      title: "Dec 31, 2026 — Dutch Aanvullende Zorgverzekering Rule",
      content:
        "Only add a 2027 aanvullende package if your insurer offers €9–€12/mo with 100% vaccine coverage (e.g. Interpolis ZonderMeer €8.82/mo, VGZ Goed €11.70/mo, Zilveren Kruis 1 Ster €12.25/mo) without extra base-policy cost — or if adding Rabies (~€192). Otherwise €210 out-of-pocket is cheaper than 12 months of premiums.",
      tags: ["urgent", "insurance", "vaccines"],
      isPinned: true,
    },
    {
      slug: "note-carryon-liquids",
      title: "6-Flight Carry-On Rule (40L, ≤7–10 kg, ≤100 ml)",
      content:
        "Every liquid/gel/cream/paste/aerosol must be in a container marked ≤100 ml inside one clear 1L ziplock bag. Wear trail runners & long pants on flight days to keep in-bag weight around 6.8–7.8 kg. Scoot TR248 allows 10 kg cabin FREE; AirAsia is 7 kg.",
      tags: ["packing", "flights"],
      isPinned: true,
    },
    {
      slug: "note-flores-decision",
      title: "Labuan Bajo Decision Point (Aug 29): Flores Loop (+6n / +€300)",
      content:
        "Skipping the 6-night Overland Flores loop (Wae Rebo, Spiderweb fields, Bajawa, Kelimutu) shifts Cambodia, Vietnam, Laos & North Thailand 6 days earlier — or lets you park those 6 extra nights in Vietnam, Laos, or Thailand.",
      tags: ["flex-days", "indonesia"],
      isPinned: true,
    },
    {
      slug: "note-learn-guitar",
      title: "Learn Guitar Along the Route Strategy",
      content:
        "Take 2–3 starter lessons in Bali (Canggu/Uluwatu Guitar Store ~€33/lesson; 4 for ~€110) for posture & first 5 chords, then practice FREE on hostel guitars in Pai (Jazz House, Mojo), Chiang Mai (Twinkle Studio / North Gate Jazz Co-Op ~€11–€19/hr), and Hanoi (Goku Music ~$10–$25/hr, 8-pack ~€45) — or carry a 500g €25 travel ukulele.",
      tags: ["extras", "guitar"],
      isPinned: false,
    },
  ];

  for (const n of notes) {
    await prisma.tripNote.upsert({
      where: { slug: n.slug },
      create: {
        tripId,
        slug: n.slug,
        title: n.title,
        content: n.content,
        tagsJson: JSON.stringify(n.tags),
        isPinned: n.isPinned,
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        title: n.title,
        content: n.content,
        tagsJson: JSON.stringify(n.tags),
        isPinned: n.isPinned,
      },
    });
  }
}
