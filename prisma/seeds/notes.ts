import type { PrismaClient } from "@prisma/client";

/**
 * Seeds pinned quick-reference operational notes (baggage rules, banking strategy, 40L packing specs).
 */
export async function seedNotes(prisma: PrismaClient, tripId: string): Promise<void> {
  const notes = [
    {
      slug: "note-airline-baggage-matrix",
      title: "Airline 0 kg Checked-Bag Trap vs Included Allowances",
      content:
        "0 kg Checked Bag: KLM (Basic/Light), Etihad (Basic), Oman Air (Super Saver), China Southern (Economy Light), China Eastern (Basic Europe–SEA).\n" +
        "Included Checked Bag: Qatar Airways (Economy Lite = 20 kg), Singapore Airlines (Economy Lite = 25 kg), EVA Air (Discount = 1×23 kg; Basic/Standard = 2×23 kg), KLM / China Southern Standard (1×23 kg).\n" +
        "Regional Freebies: Firefly FY2446 includes 10 kg checked + 7 kg cabin FREE; Scoot TR248 includes 10 kg cabin FREE across 2 pieces.",
      tagsJson: JSON.stringify(["flights", "baggage", "traps"]),
      isPinned: true,
      sourceDoc: "Audit.docx",
    },
    {
      slug: "note-dutch-banking-atm",
      title: "Dutch Banking & Southeast Asia ATM Strategy",
      content:
        "Carry 2 separate networks: Trade Republic Visa (unlimited free withdrawals ≥€100) or Wise Visa + Revolut Mastercard backup.\n" +
        "Thailand: 250 THB Visa vs 350 THB Mastercard (AEON mall/Big C = 150 THB). Withdraw 20k–30k THB on Visa; ALWAYS decline DCC.\n" +
        "Malaysia: Conflicting RM 12 vs RM 0 reports — check screen! Withdraw RM 500+ at 16:00 Jerantut ATM stop (Kuala Tahan has NO ATMs).\n" +
        "Indonesia: Mandiri charges IDR 50k; BNI, Maybank, Danamon reported fee-free at bank branches. Use branch ATMs & wiggle card slot.",
      tagsJson: JSON.stringify(["money", "atm", "banking"]),
      isPinned: true,
      sourceDoc: "Audit.docx",
    },
    {
      slug: "note-40l-packing-list",
      title: "40L Carry-On Pack (≤8.5–9.5 kg) & Mandatory Gear",
      content:
        "Keep 40L backpack ≤8.5–9.5 kg to fly Scoot (10 kg) & Firefly (10 kg + 7 kg) at €0 surcharge.\n" +
        "Must-pack items:\n" +
        "- Closed-toe sneakers (mandatory at Full Moon Party + Bromo/Ijen/Rinjani)\n" +
        "- 30–50% DEET (dengue prevention; Qdenga restricted in NL)\n" +
        "- Compact dry bag (Sanur→Penida open-deck boat + 4D3N Komodo liveaboard)\n" +
        "- Light warm layer (Cameron Highlands 16–23°C, Bromo 03:00, Rinjani 3,726m)\n" +
        "- Dutch SIM kept active for banking SMS + Airalo Asialink 50GB/90d eSIM ($69)",
      tagsJson: JSON.stringify(["packing", "gear"]),
      isPinned: true,
      sourceDoc: "Both",
    },
  ];

  for (const n of notes) {
    const existing = await prisma.tripNote.findUnique({ where: { slug: n.slug } });
    if (!existing) {
      await prisma.tripNote.create({ data: { ...n, tripId } });
    }
  }
}
