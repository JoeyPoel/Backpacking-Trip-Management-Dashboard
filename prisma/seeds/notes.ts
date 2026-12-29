import type { PrismaClient } from "@prisma/client";

/**
 * Seeds pinned operational & strategy notes from the 100N Gulf + Andaman SEA 2027 Master Trip Plan.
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
      slug: "note-andaman-swap",
      title: "6-Night Andaman Swap (Flores Removed → Back to 100n)",
      content:
        "Swapped the 6n Overland Flores loop (+€300) for the 6n Andaman Coast adventure (Jul 21–27: Phang Nga Bay, Krabi Mainland, Tonsai/Railay, Phi Phi pre-Maya Bay closure, Ko Lanta → KBV) while saving ~€100–€150 switching Flight #2 from Koh Samui (USM) to Krabi (KBV→SIN, Scoot 10 kg FREE). Keeps realistic all-in total around €7,700 (€7,070 cash still needed).",
      tags: ["route", "thailand", "budget"],
      isPinned: true,
    },
    {
      slug: "note-carryon-liquids",
      title: "6-Flight Carry-On Rule (40L, ≤7–10 kg, ≤100 ml)",
      content:
        "Every liquid/gel/cream/paste/aerosol must be in a container marked ≤100 ml inside one clear 1L ziplock bag. Wear trail runners & long pants on flight days to keep in-bag weight around 6.8–7.8 kg. Scoot KBV→SIN & TR248 SIN→YIA allow 10 kg cabin FREE; AirAsia is 7 kg.",
      tags: ["packing", "flights"],
      isPinned: true,
    },
    {
      slug: "note-labuan-bajo-buffer",
      title: "Labuan Bajo Sea-Delay Buffer (Aug 31–Sep 2)",
      content:
        "Labuan Bajo (2n) stays as the Komodo liveaboard sea-delay buffer + Rangko Cave & Batu Cermin before Flight #4 (LBJ → KUL/SIN → SAI) on Thu Sep 2 (direct AirAsia AK311 day via KUL, or Scoot via SIN). Return flight is Thu Oct 14, 2027.",
      tags: ["buffer", "indonesia"],
      isPinned: false,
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
