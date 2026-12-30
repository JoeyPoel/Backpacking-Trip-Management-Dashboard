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
    name: "Reisprik Hoorn Consult",
    category: "CONSULT_ADMIN",
    priority: "CORE",
    status: "NEEDED",
    dosesRequired: 1,
    dosesCompleted: 0,
    estimatedEur: 35,
    targetWindow: "May – Early Jun 2027",
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Chosen clinic: contracted Reisprik Hoorn out-of-pocket (skipping Dutch aanvullende zorgverzekering switch). Total standard package = €198.",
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
    estimatedEur: 35,
    targetWindow: "May – Early Jun 2027",
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core 1-dose booster covering all 6 Southeast Asia countries (included in €198 Reisprik Hoorn standard package).",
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
    estimatedEur: 72,
    targetWindow: "May – Early Jun 2027",
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core pre-trip shot covering food/waterborne Hepatitis A across all 6 countries (included in €198 Reisprik Hoorn standard package).",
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
    estimatedEur: 51,
    targetWindow: "May – Early Jun 2027",
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Core shot for street food and overland travel in TH, ID, KH, VN & LA (included in €198 Reisprik Hoorn standard package).",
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
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Mandatory physical immunization record (included in €198 Reisprik Hoorn standard package). Pack with your Dutch passport.",
    officialUrl: "https://www.ggdreisvaccinaties.nl/",
    verificationStatus: "VERIFIED_IN_DOC",
  },
  {
    slug: "vac-rabies-prep",
    orderIndex: 6,
    name: "Rabies Pre-Exposure (PrEP — 2× Doses ≥7d apart)",
    category: "VACCINE",
    priority: "OPTIONAL",
    status: "SKIPPED",
    dosesRequired: 2,
    dosesCompleted: 0,
    estimatedEur: 194,
    targetWindow: "May – Early Jun 2027",
    clinicName: "Reisprik Hoorn",
    appliesToCountries: "TH,SG,ID,KH,VN,LA",
    guidanceNote:
      "Optional +€194 add-on at Reisprik Hoorn (2× doses spaced ≥7 days apart → €392 total out-of-pocket; trip total €7,813 w/ Rabies vs €7,619 without).",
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
      "Qdenga is restricted in the Netherlands. Primary defense: dengue-smart muted/light-contrast clothing palette + 30–50% DEET spray (≤100 ml container) during daytime across all 6 countries.",
    officialUrl: "https://lcr.nl/infectieziekten/390",
    verificationStatus: "VERIFIED_IN_DOC",
  },
];

/**
 * Seeds the 7 source-grounded vaccination records for the Final Adjusted Solo Trip Plan
 * (Reisprik Hoorn out-of-pocket: €198 core sum, +€194 optional 2× Rabies = €392).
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
        sourceDoc: "SEA-2027-Final-Adjusted",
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
