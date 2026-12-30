import type { PrismaClient } from "@prisma/client";

/**
 * Seeds pinned operational & strategy notes from the Final Adjusted 100-Night Solo Trip Plan.
 */
export async function seedNotes(prisma: PrismaClient, tripId: string): Promise<void> {
  const notes = [
    {
      slug: "note-reisprik-hoorn",
      title: "Vaccines Decided: Reisprik Hoorn Out-of-Pocket",
      content:
        "Skipping the Dutch aanvullende zorgverzekering switch. Using contracted Reisprik Hoorn out-of-pocket: €198 standard (DTP, Hep A, Typhoid, consult & yellow booklet) or €392 w/ 2× Rabies spaced ≥7d apart (+€194 → €7,813 all-in vs €7,619 without).",
      tags: ["vaccines", "insurance", "decided"],
      isPinned: true,
    },
    {
      slug: "note-id-29d-zero-ext",
      title: "Indonesia = 29 Calendar Days (Zero e-VOA Extension!)",
      content:
        "Aug 1 – Sun Aug 29 fits cleanly inside the basic IDR 500,000 (~€28) 30-day e-VOA with zero biometric immigration visits in Bali (drops Canggu, consolidates Sidemen + Amed into 3n East Bali, trims Gili T to 2n, swaps Kuta Lombok for Senggigi saving ~5h).",
      tags: ["visa", "indonesia", "route"],
      isPinned: true,
    },
    {
      slug: "note-hybrid-banking",
      title: "Hybrid Banking Setup (~€48 Total 100-Night Fee Cost)",
      content:
        "Carry €700 crisp EUR cash from NL (€500 swapped at SuperRich Bangkok @ ~0.2% spread; €200 crisp USD/EUR for Cambodia $30 & Laos $40 VOA). Use Revolut Standard within free caps (€1,000/mo weekday FX, €200/mo ATM) + upgrade Rabobank to Rabo Comfort for 4 months (+€13.40) for €0 fixed ATM fee (+1.4% FX). Always withdraw in local currency.",
      tags: ["banking", "atm", "budget"],
      isPinned: true,
    },
    {
      slug: "note-sia-powerbank-ban",
      title: "SIA / Scoot Jan 1, 2027 >100 Wh Power Bank Rule",
      content:
        "BlueBuilt 20,000 mAh 45W (314 g) replaces scratched Action Re-Load. Crisp factory Wh label required! Keep in seat pocket only — never in overhead bin or charging during flight. Pair with ~6.7–6.9 kg dry worn-weight 40L pack (Scoot 10 kg & SQ 7 kg + personal item).",
      tags: ["packing", "flights", "safety"],
      isPinned: true,
    },
    {
      slug: "note-key-schedule-fixes",
      title: "Critical Timetable & Closure Fixes Locked In",
      content:
        "SRT Express #85 South (Jul 10): 20:52 → 06:23 (T-30d ~Jun 10) · KA Malioboro Ekspres (Aug 4): 10:50 → 17:30 · KA Sri Tanjung (Aug 6): UPDATED 14:59 (NOT 15:40!) · Ijen Sat Aug 7 clears Clean Friday Aug 6 · Wanua Tue Aug 24 (SiOra 1,000/d) · Ban Don Slow Boat Pier ~400k LAK · SRT #10 (Oct 11): 18:20 → 05:23–05:47 (T-90d ~Jul 13).",
      tags: ["trains", "closures", "schedule"],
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
        sourceDoc: "SEA-2027-Final-Adjusted",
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
