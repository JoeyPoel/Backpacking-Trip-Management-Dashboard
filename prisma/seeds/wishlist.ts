import type { PrismaClient } from "@prisma/client";

const WISHLIST_ITEMS: Array<{
  slug: string;
  orderIndex: number;
  title: string;
  priceLabel: string;
  minEur: number;
  maxEur: number;
  retailers: string;
  productUrl?: string;
  specNote?: string;
}> = [
  {
    slug: "wish-padlock",
    orderIndex: 1,
    title: "Stevig 4-cijferig cijferslot (bijv. ABUS of Master Lock)",
    priceLabel: "€15–€25",
    minEur: 15,
    maxEur: 25,
    retailers: "Bol.com, Bever, ANWB of Gamma/Praxis",
  },
  {
    slug: "wish-sleep-mask",
    orderIndex: 2,
    title: "100% blackout slaapmasker (3D voorgevormd, volledig lichtdicht)",
    priceLabel: "€15–€25",
    minEur: 15,
    maxEur: 25,
    retailers: "Bol.com of Bever",
  },
  {
    slug: "wish-gan-adapter",
    orderIndex: 3,
    title: "Snelladende GaN-wereldstekker (min. 65W, meerdere USB-C poorten)",
    priceLabel: "€35–€55",
    minEur: 35,
    maxEur: 55,
    retailers: "Bol.com of Coolblue (Anker, Ugreen of Skross)",
  },
  {
    slug: "wish-bluebuilt-powerbank",
    orderIndex: 4,
    title: "BlueBuilt Power Bank 20.000 mAh met Snelladen 45 Watt",
    priceLabel: "€34,99",
    minEur: 34.99,
    maxEur: 34.99,
    retailers: "Coolblue",
    productUrl: "https://www.coolblue.nl/product/959639/bluebuilt-power-bank-20-000-met-snelladen-45-watt.html",
    specNote: "314g, 45W in/uit",
  },
  {
    slug: "wish-usbc-cable",
    orderIndex: 5,
    title: "Stevige USB-C snellaadkabel (1,5–2 m, min. 60W–100W, gevlochten)",
    priceLabel: "€10–€18",
    minEur: 10,
    maxEur: 18,
    retailers: "Bol.com, Coolblue of MediaMarkt (Anker of Ugreen)",
  },
  {
    slug: "wish-headlamp",
    orderIndex: 6,
    title: "USB-C oplaadbare hoofdlamp (met rood-lichtstand)",
    priceLabel: "€18–€30",
    minEur: 18,
    maxEur: 30,
    retailers: "Decathlon, Bever of Bol.com",
  },
  {
    slug: "wish-dry-bag",
    orderIndex: 7,
    title: "Waterdichte dry bag (exact 10–15L)",
    priceLabel: "€12–€25",
    minEur: 12,
    maxEur: 25,
    retailers: "Decathlon, Bever of Bol.com",
  },
  {
    slug: "wish-daypack",
    orderIndex: 8,
    title: "Opvouwbare dagrugzak (15–20L, superklein opvouwbaar)",
    priceLabel: "€12–€25",
    minEur: 12,
    maxEur: 25,
    retailers: "Decathlon, Bever of Bol.com (Forclaz Travel Compact / Osprey Ultralight Stuff Pack)",
  },
  {
    slug: "wish-packing-cubes",
    orderIndex: 9,
    title: "Compressie packing cubes (set van 2–3)",
    priceLabel: "€15–€25",
    minEur: 15,
    maxEur: 25,
    retailers: "Decathlon, Bever of Bol.com",
  },
  {
    slug: "wish-microfiber-towel",
    orderIndex: 10,
    title: "Grote sneldrogende microvezel handdoek (maat L)",
    priceLabel: "€10–€20",
    minEur: 10,
    maxEur: 20,
    retailers: "Decathlon, Bever of ANWB",
  },
  {
    slug: "wish-toiletry-bag",
    orderIndex: 11,
    title: "Compacte ophangbare toilettas (lichtgewicht)",
    priceLabel: "€15–€25",
    minEur: 15,
    maxEur: 25,
    retailers: "Decathlon, Bever of Bol.com",
  },
  {
    slug: "wish-soft-flask",
    orderIndex: 12,
    title: "Opvouwbare 1L waterfles / drinkzak (soft flask)",
    priceLabel: "€12–€25",
    minEur: 12,
    maxEur: 25,
    retailers: "Bever, Decathlon of Bol.com (Platypus SoftBottle 1L / Hydrapak Stow 1L)",
    specNote: "Rolt leeg plat op",
  },
  {
    slug: "wish-silicone-lunchbox",
    orderIndex: 13,
    title: "Opvouwbaar siliconen lunchbakje (écht inklapbaar siliconen)",
    priceLabel: "€10–€15",
    minEur: 10,
    maxEur: 15,
    retailers: "Decathlon, Bol.com of Xenos/IKEA",
    specNote: "Geen hard plastic (Rinjani rules)",
  },
  {
    slug: "wish-phone-pouch-carabiners",
    orderIndex: 14,
    title: "Waterdicht telefoonhoesje met koord + 2 kleine karabijnhaken",
    priceLabel: "€12–€20",
    minEur: 12,
    maxEur: 20,
    retailers: "Decathlon of Bol.com",
  },
  {
    slug: "wish-beanie-gloves-buff",
    orderIndex: 15,
    title: "Dunne muts, dunne onderhandschoenen & nekwarmer/buff",
    priceLabel: "€12–€25",
    minEur: 12,
    maxEur: 25,
    retailers: "Decathlon of Bever",
    specNote: "Voor 0–8°C op vulkaantoppen",
  },
  {
    slug: "wish-clothesline",
    orderIndex: 16,
    title: "Mini elastische reiswaslijn",
    priceLabel: "€6–€10",
    minEur: 6,
    maxEur: 10,
    retailers: "Decathlon, Bever, ANWB of Bol.com",
  },
  {
    slug: "wish-travel-care-kit",
    orderIndex: 17,
    title: "Reis-verzorgingssetje (DEET 40–50%, Reef-Safe SPF 50, Shampoo bar, Compeed & ORS)",
    priceLabel: "€10–€25",
    minEur: 10,
    maxEur: 25,
    retailers: "Kruidvat, Etos, Holland & Barrett, Lush, HappySoaps of Bever",
    specNote: "Alles max. 100 ml!",
  },
  {
    slug: "wish-trip-pot-contribution",
    orderIndex: 18,
    title: "Bijdrage aan mijn gear- of reispotje (flexibel / ervaring)",
    priceLabel: "Vrij bedrag",
    minEur: 0,
    maxEur: 0,
    retailers: "Bijv. kookcursus, Pa Pae meditatieretraite, canyoning of Komodo-boot",
    specNote: "Geen cadeaubonnen nodig — super flexibel!",
  },
];

const FLEX_DAY_ALLOCATIONS: Array<{
  slug: string;
  orderIndex: number;
  title: string;
  countryCode: string;
  extraNights: number;
  estimatedEur: number;
  windowNote: string;
  whyWorthIt: string;
  isSelected: boolean;
}> = [
  {
    slug: "flex-overland-flores",
    orderIndex: 1,
    title: "Overland Flores Loop (Wae Rebo, Bajawa & Kelimutu)",
    countryCode: "ID",
    extraNights: 6,
    estimatedEur: 300,
    windowNote: "Aug 29 – Sep 4 (zero flights)",
    whyWorthIt: "Spiderweb rice fields, cloud-forest cone-house village (Wae Rebo), Bena megalithic village & tri-colored Kelimutu lakes.",
    isSelected: true,
  },
  {
    slug: "flex-cao-bang-ban-gioc",
    orderIndex: 2,
    title: "Cao Bang — Ban Gioc Waterfall & Nguom Ngao Cave",
    countryCode: "VN",
    extraNights: 3,
    estimatedEur: 120,
    windowNote: "East of Ha Giang (+24d VN visa margin)",
    whyWorthIt: "Epic border waterfall extension right after finishing the 4D3N Ha Giang Loop.",
    isSelected: false,
  },
  {
    slug: "flex-gibbon-experience",
    orderIndex: 3,
    title: "The Gibbon Experience (3D2N Classic / 2D1N Giant Loop)",
    countryCode: "LA",
    extraNights: 3,
    estimatedEur: 290,
    windowNote: "Starts minutes from Huay Xai Slow Boat pier (+24d LA margin)",
    whyWorthIt: "Canopy treehouse sleeps & ziplines up to 570 m (€228 2D1N / €355 3D2N).",
    isSelected: false,
  },
  {
    slug: "flex-vang-vieng-kong-lor",
    orderIndex: 4,
    title: "Vang Vieng & Kong Lor Cave (7.5 km subterranean river)",
    countryCode: "LA",
    extraNights: 3,
    estimatedEur: 110,
    windowNote: "55m south of LPQ by high-speed train (+24d LA margin)",
    whyWorthIt: "Dramatic limestone karst river cave boat trip and lagoons.",
    isSelected: false,
  },
  {
    slug: "flex-koh-rong",
    orderIndex: 5,
    title: "Koh Rong / Koh Rong Samloem Islands",
    countryCode: "KH",
    extraNights: 3,
    estimatedEur: 110,
    windowNote: "South Cambodia (+24d KH visa margin)",
    whyWorthIt: "Relaxed white-sand islands & turquoise water extension from Phnom Penh.",
    isSelected: false,
  },
  {
    slug: "flex-sukhothai",
    orderIndex: 6,
    title: "Sukhothai Historical Park",
    countryCode: "TH",
    extraNights: 2,
    estimatedEur: 70,
    windowNote: "Between Chiang Mai & Ayutthaya (North TH)",
    whyWorthIt: "Quiet cycling through ancient Siamese ruins before reaching Bangkok.",
    isSelected: false,
  },
  {
    slug: "flex-ang-thong-camping",
    orderIndex: 7,
    title: "Ang Thong Deserted Island Camping (Koh Wua Ta Lap)",
    countryCode: "TH",
    extraNights: 1,
    estimatedEur: 103,
    windowNote: "Off Koh Phangan (Jul 18–22)",
    whyWorthIt: "Empty beach, langurs, Milky Way & sunrise over 42 islands after 15:00.",
    isSelected: false,
  },
  {
    slug: "flex-pa-pae-retreat",
    orderIndex: 8,
    title: "Pa Pae Meditation Retreat (3-Day Structured)",
    countryCode: "TH",
    extraNights: 3,
    estimatedEur: 40,
    windowNote: "Highway 1095 between Pai & Chiang Mai (Oct 8)",
    whyWorthIt: "1,500 THB all-in room, 2 meals/day & white clothes (cash/Wise only, no ATM in village).",
    isSelected: false,
  },
];

/**
 * Seeds the 18 Dutch shareable wishlist items and 8 flex-day allocation options.
 */
export async function seedWishlistAndFlex(prisma: PrismaClient, tripId: string): Promise<void> {
  for (const w of WISHLIST_ITEMS) {
    const existing = await prisma.wishlistItem.findUnique({ where: { slug: w.slug } });
    if (!existing) {
      await prisma.wishlistItem.create({
        data: {
          tripId,
          slug: w.slug,
          orderIndex: w.orderIndex,
          title: w.title,
          priceLabel: w.priceLabel,
          minEur: w.minEur,
          maxEur: w.maxEur,
          retailers: w.retailers,
          productUrl: w.productUrl ?? null,
          specNote: w.specNote ?? null,
          status: "AVAILABLE",
          isUserCreated: false,
        },
      });
    } else if (!existing.isUserCreated) {
      await prisma.wishlistItem.update({
        where: { id: existing.id },
        data: {
          orderIndex: w.orderIndex,
          title: w.title,
          priceLabel: w.priceLabel,
          minEur: w.minEur,
          maxEur: w.maxEur,
          retailers: w.retailers,
          productUrl: w.productUrl ?? null,
          specNote: w.specNote ?? null,
        },
      });
    }
  }

  for (const f of FLEX_DAY_ALLOCATIONS) {
    const existing = await prisma.flexDayAllocation.findUnique({ where: { slug: f.slug } });
    if (!existing) {
      await prisma.flexDayAllocation.create({
        data: {
          tripId,
          slug: f.slug,
          orderIndex: f.orderIndex,
          title: f.title,
          countryCode: f.countryCode,
          extraNights: f.extraNights,
          estimatedEur: f.estimatedEur,
          windowNote: f.windowNote,
          whyWorthIt: f.whyWorthIt,
          isSelected: f.isSelected,
          isUserCreated: false,
        },
      });
    } else if (!existing.isUserCreated) {
      await prisma.flexDayAllocation.update({
        where: { id: existing.id },
        data: {
          orderIndex: f.orderIndex,
          title: f.title,
          countryCode: f.countryCode,
          extraNights: f.extraNights,
          estimatedEur: f.estimatedEur,
          windowNote: f.windowNote,
          whyWorthIt: f.whyWorthIt,
        },
      });
    }
  }
}
