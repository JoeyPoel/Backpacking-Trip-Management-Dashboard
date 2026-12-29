import type {
  PrismaClient,
  VaccinationCategory,
  VaccinationPriority,
  VaccinationStatus,
  VerificationStatus,
} from "@prisma/client";

interface VaccinationSeed {
  slug: string;
  orderIndex: number;
  name: string;
  category: VaccinationCategory;
  priority: VaccinationPriority;
  status: VaccinationStatus;
  dosesRequired: number;
  dosesCompleted: number;
  estimatedEur: number;
  targetWindow: string;
  clinicName?: string;
  appliesToCountries: string;
  guidanceNote: string;
  officialUrl?: string;
  verificationStatus: VerificationStatus;
}

const VACCINATION_SEEDS: VaccinationSeed[] = [
  {
    slug: "vac-ggd-consult",
    orderIndex: 1,
    name: "GGD Reizigersadvies Consult",
    category: "CONSULT_ADMIN",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 35,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Mandatory travel health intake consultation (GGD/LCR benchmark €35) to verify personal immunization history and administer shots 4–6 weeks before Jul 5 departure.",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-dtp",
    orderIndex: 2,
    name: "DTP (Diphtheria, Tetanus, Polio)",
    category: "VACCINE",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 34,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core recommended 1-dose booster across all 6 Southeast Asia countries if last booster is expired (GGD/LCR tariff benchmark €34).",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-hep-a",
    orderIndex: 3,
    name: "Hepatitis A",
    category: "VACCINE",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 70,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core recommended pre-trip shot covering food/waterborne Hepatitis A across all 6 countries (GGD/LCR benchmark €70).",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-typhoid",
    orderIndex: 4,
    name: "Typhoid (Buiktyfus)",
    category: "VACCINE",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 48,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core recommended shot for street food and overland travel in Thailand, Indonesia, Cambodia, Vietnam & Laos (GGD/LCR benchmark €48).",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-yellow-booklet",
    orderIndex: 5,
    name: "Yellow Vaccination Booklet (Gele Boekje)",
    category: "CONSULT_ADMIN",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 5,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Mandatory physical immunization record (benchmark €5). Pack inside waterproof sleeve alongside your Dutch passport.",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-rabies-prep",
    orderIndex: 6,
    name: "Rabies Pre-Exposure (PrEP — 2x Doses)",
    category: "VACCINE",
    priority: "OPTIONAL",
    status: "SKIPPED",
    dosesRequired: 2,
    dosesCompleted: 0,
    estimatedEur: 192,
    targetWindow: "May – Early Jun 2027",
    clinicName: "GGD Hollands Noorden",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Optional +€192 add-on at GGD Hollands Noorden (€87–€110/dose range in audit). Adding Rabies makes a €9–€12/mo Dutch aanvullende zorgverzekering package significantly more likely to pay off.",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "NEEDS_LIVE_CHECK",
  },
  {
    slug: "vac-dengue-qdenga",
    orderIndex: 7,
    name: "Dengue (Qdenga) — Restricted in NL",
    category: "PREVENTION",
    priority: "RESTRICTED_INFO",
    status: "NOT_ELIGIBLE",
    dosesRequired: 0,
    dosesCompleted: 0,
    estimatedEur: 0,
    targetWindow: "All Trip (Daytime Prevention)",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Per LCR / LUMC guidance, Qdenga is restricted in the Netherlands to travelers with prior confirmed dengue >1 year ago. Primary protection: 30–50% DEET spray (≤100 ml container for 6-flight carry-on rule) during daytime across all 6 countries.",
    officialUrl: "https://lcr.nl/infectieziekten/390",
    verificationStatus: "VERIFIED_IN_DOC",
  },
];

/**
 * Seeds the 7 source-grounded vaccination, consult & prevention records from the
 * authoritative workspace audit docs and SEA 2027 trip bible (zero fabricated medical claims).
 */
export async function seedVaccinations(prisma: PrismaClient, tripId: string): Promise<void> {
  for (const v of VACCINATION_SEEDS) {
    await prisma.vaccinationRecord.upsert({
      where: { slug: v.slug },
      create: {
        tripId,
        slug: v.slug,
        orderIndex: v.orderIndex,
        name: v.name,
        category: v.category,
        priority: v.priority,
        status: v.status,
        dosesRequired: v.dosesRequired,
        dosesCompleted: v.dosesCompleted,
        estimatedEur: v.estimatedEur,
        targetWindow: v.targetWindow,
        clinicName: v.clinicName ?? null,
        appliesToCountries: v.appliesToCountries,
        guidanceNote: v.guidanceNote,
        officialUrl: v.officialUrl ?? null,
        verificationStatus: v.verificationStatus,
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        orderIndex: v.orderIndex,
        name: v.name,
        category: v.category,
        priority: v.priority,
        dosesRequired: v.dosesRequired,
        estimatedEur: v.estimatedEur,
        targetWindow: v.targetWindow,
        clinicName: v.clinicName ?? null,
        appliesToCountries: v.appliesToCountries,
        guidanceNote: v.guidanceNote,
        officialUrl: v.officialUrl ?? null,
        verificationStatus: v.verificationStatus,
      },
    });
  }
}
