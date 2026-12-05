import type {
  GearCategory,
  GearLinkStatus,
  GearStatus,
  PrismaClient,
} from "@prisma/client";

export interface SeedGearItemInput {
  slug: string;
  orderIndex: number;
  name: string;
  category: GearCategory;
  status?: GearStatus;
  quantity?: number;
  wornOnTransit?: boolean;
  estimatedVolumeLiters: number;
  estimatedWeightGrams: number;
  budgetPriceEur: number;
  midRangePriceEur: number;
  includedInMainBudget?: boolean;
  isEssential?: boolean;
  retailerName: string;
  purchaseUrl: string;
  altPurchaseUrl?: string;
  linkStatus: GearLinkStatus;
  whyNeededNote: string;
  tripTags: string[];
}

export interface SeedGearExclusionInput {
  slug: string;
  orderIndex: number;
  itemName: string;
  reason: string;
  insteadUse: string;
}

/**
 * Audited 29-item 40L One-Bag Southeast Asia 2027 packing & shopping list.
 * In-bag volume (excluding wornOnTransit shoes 6.5 L + pants 1.5 L) = 30.1 L (target 24–35 L).
 * In-bag weight (excluding wornOnTransit shoes 700 g + pants 300 g) = 7,140 g / 7.14 kg (target 6.0–8.2 kg).
 * All shopping links use verified official domains or verified retailer search URLs (no guessed slugs).
 */
export const FLAGSHIP_GEAR_ITEMS: SeedGearItemInput[] = [
  // 1. Bag System
  {
    slug: "gear-40l-clamshell-pack",
    orderIndex: 1,
    name: "40L Clamshell Travel Backpack (Forclaz Travel 500 40L / Osprey Farpoint 40)",
    category: "BAG_SYSTEM",
    estimatedVolumeLiters: 0,
    estimatedWeightGrams: 1500,
    budgetPriceEur: 70,
    midRangePriceEur: 160,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=forclaz+travel+500+40l",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=osprey+farpoint+40",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Front-loading 40L clamshell with supportive hip belt fits Scoot 10 kg cabin & Firefly 10 kg checked limits cleanly; try loaded in-store before finalizing.",
    tripTags: ["Flights", "40L Max"],
  },
  {
    slug: "gear-packable-daypack",
    orderIndex: 2,
    name: "Packable 15–20L Daypack",
    category: "BAG_SYSTEM",
    estimatedVolumeLiters: 1.0,
    estimatedWeightGrams: 200,
    budgetPriceEur: 12,
    midRangePriceEur: 35,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=opvouwbare+rugzak+20l",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=packable+daypack+20l",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Rolls flat inside main pack and deploys for Monk's Trail, Taman Negara jungle trails, Cameron Highlands, Bromo, and Kawah Ijen.",
    tripTags: ["Taman Negara", "Bromo", "Ijen"],
  },
  {
    slug: "gear-waterproof-dry-bag",
    orderIndex: 3,
    name: "10L–15L Waterproof Dry Bag",
    category: "BAG_SYSTEM",
    estimatedVolumeLiters: 1.0,
    estimatedWeightGrams: 200,
    budgetPriceEur: 12,
    midRangePriceEur: 25,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=waterdichte+tas+15l",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=dry+bag+15l",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Essential for splashy open-deck boats (Nusa Penida, Gili T), Taman Negara rapid shooting, Pai tubing, and 4-day Komodo liveaboard kit.",
    tripTags: ["Komodo", "Taman Negara", "Pai", "Boats"],
  },
  {
    slug: "gear-packing-cubes",
    orderIndex: 4,
    name: "Compression Packing Cubes (Set of 2–3)",
    category: "BAG_SYSTEM",
    estimatedVolumeLiters: 0.5,
    estimatedWeightGrams: 150,
    budgetPriceEur: 12,
    midRangePriceEur: 25,
    retailerName: "Decathlon NL / Bol.com",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=packing+cubes",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=compression+packing+cubes",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Compresses 7-day capsule wardrobe cleanly in dorms and on Sleeper Train #9.",
    tripTags: ["Hostels", "40L Max"],
  },
  {
    slug: "gear-backpack-rain-cover",
    orderIndex: 5,
    name: "40L Backpack Rain Cover",
    category: "BAG_SYSTEM",
    estimatedVolumeLiters: 0.5,
    estimatedWeightGrams: 100,
    budgetPriceEur: 10,
    midRangePriceEur: 20,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=regenhoes+rugzak+40l",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=regenhoes+rugzak+40l",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Protects main bag in July tropical downpours and on wet boat decks (skip if included with pack).",
    tripTags: ["Rainy Season", "Boats"],
  },

  // 2. Footwear & Clothing (7-Day Capsule + Volcano Layer)
  {
    slug: "gear-trail-running-shoes",
    orderIndex: 6,
    name: "Breathable Non-Gore-Tex Trail Running Shoes",
    category: "FOOTWEAR_CLOTHING",
    wornOnTransit: true,
    estimatedVolumeLiters: 6.5,
    estimatedWeightGrams: 700,
    budgetPriceEur: 80,
    midRangePriceEur: 155,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=trailrunningschoenen+heren",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=trailrunningschoenen",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Worn on transit days to save 6.5 L / 700 g in-bag. Handles Rinjani scree & Taman Negara mud, dries fast (avoid Gore-Tex), and meets mandatory closed-toe sneaker rule at Koh Phangan Full Moon Party.",
    tripTags: ["Rinjani", "Full Moon", "Taman Negara", "Worn on Transit"],
  },
  {
    slug: "gear-sandals-flipflops",
    orderIndex: 7,
    name: "Lightweight Sandals / Flip-Flops",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 2.5,
    estimatedWeightGrams: 350,
    budgetPriceEur: 12,
    midRangePriceEur: 30,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=teenslippers",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=slippers",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Hostel showers, beaches, and island towns across Koh Tao, Perhentian, and Bali.",
    tripTags: ["Hostels", "Islands"],
  },
  {
    slug: "gear-ultralight-rain-jacket",
    orderIndex: 8,
    name: "Packable Ultralight Rain Jacket",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 1.5,
    estimatedWeightGrams: 250,
    budgetPriceEur: 30,
    midRangePriceEur: 80,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=regenjas+wandelen+lichtgewicht",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=lichtgewicht+regenjas",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "July afternoon monsoon showers in Chiang Mai, Pai, and Taman Negara.",
    tripTags: ["Chiang Mai", "Pai", "Taman Negara"],
  },
  {
    slug: "gear-packable-puffer",
    orderIndex: 9,
    name: "Ultralight Packable Down/Synthetic Puffer (e.g., Decathlon MT100)",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 2.5,
    estimatedWeightGrams: 350,
    budgetPriceEur: 60,
    midRangePriceEur: 100,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=forclaz+mt100+donsjas",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=packable+down+jacket",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Freezing 02:00–03:00 summit climbs on Bromo, Ijen, and Rinjani (3,726 m), cool Cameron Highlands, and freezing AC sleeper trains.",
    tripTags: ["Bromo", "Ijen", "Rinjani", "Sleeper #9"],
  },
  {
    slug: "gear-quickdry-long-pants",
    orderIndex: 10,
    name: "Lightweight Quick-Dry Long Pants",
    category: "FOOTWEAR_CLOTHING",
    wornOnTransit: true,
    estimatedVolumeLiters: 1.5,
    estimatedWeightGrams: 300,
    budgetPriceEur: 25,
    midRangePriceEur: 55,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=wandelbroek+sneldrogend",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=lichtgewicht+wandelbroek",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Worn on transit days. Covers knees for Bangkok temples & Batu Caves dress codes, mosquito barrier in Taman Negara, and sunrise volcano hikes.",
    tripTags: ["Temples", "Taman Negara", "Rinjani", "Worn on Transit"],
  },
  {
    slug: "gear-quickdry-tshirts",
    orderIndex: 11,
    name: "Quick-Dry / Merino T-Shirts (4–5x)",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 5.0,
    estimatedWeightGrams: 750,
    budgetPriceEur: 40,
    midRangePriceEur: 90,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=merino+t-shirt+heren",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=merino+t-shirt",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "7-day capsule wardrobe washed weekly at cheap local €1/kg laundrettes.",
    tripTags: ["7-Day Capsule"],
  },
  {
    slug: "gear-hybrid-shorts",
    orderIndex: 12,
    name: "Hybrid Swim/Walk Shorts (2–3x)",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 3.0,
    estimatedWeightGrams: 500,
    budgetPriceEur: 30,
    midRangePriceEur: 60,
    retailerName: "Decathlon NL / Bol.com",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=boardshorts+heren",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=hybrid+swim+shorts",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Doubles as everyday tropical shorts and island/liveaboard swimwear.",
    tripTags: ["Islands", "Komodo", "7-Day Capsule"],
  },
  {
    slug: "gear-underwear-merino-socks",
    orderIndex: 13,
    name: "Quick-Dry Underwear (7x) & Merino Socks (4x incl. thick Rinjani pairs)",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 2.5,
    estimatedWeightGrams: 450,
    budgetPriceEur: 35,
    midRangePriceEur: 65,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=merino+wandelsokken",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=merino+sokken",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Merino socks cushion feet and prevent blisters during steep volcanic scree descents on Rinjani.",
    tripTags: ["Rinjani", "7-Day Capsule"],
  },
  {
    slug: "gear-beanie-liner-gloves",
    orderIndex: 14,
    name: "Ultralight Beanie & Thin Liner Gloves",
    category: "FOOTWEAR_CLOTHING",
    estimatedVolumeLiters: 0.5,
    estimatedWeightGrams: 80,
    budgetPriceEur: 12,
    midRangePriceEur: 25,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=merino+muts+handschoenen",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=liner+gloves",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Highest warmth-to-weight ratio for pre-dawn windchill at 3,726 m Rinjani summit.",
    tripTags: ["Rinjani", "Bromo", "Ijen"],
  },

  // 3. Hostel, Train & Expedition Gear
  {
    slug: "gear-combination-padlock",
    orderIndex: 15,
    name: "4-Digit Combination Padlock",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 0.2,
    estimatedWeightGrams: 80,
    budgetPriceEur: 8,
    midRangePriceEur: 15,
    retailerName: "Decathlon NL / Bol.com",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=cijferslot+bagage",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=cijferslot+koffer+tsa",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Locks dorm lockers and secures backpack zippers overnight on SRT Sleeper Train #9.",
    tripTags: ["Hostels", "Sleeper #9"],
  },
  {
    slug: "gear-microfiber-towel",
    orderIndex: 16,
    name: "Large Quick-Dry Microfiber Towel",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 1.2,
    estimatedWeightGrams: 220,
    budgetPriceEur: 10,
    midRangePriceEur: 25,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=microvezel+handdoek+L",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=reishanddoek",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Dorm hostels rarely include towels free; dries rapidly on 4D3N Komodo boat decks.",
    tripTags: ["Hostels", "Komodo"],
  },
  {
    slug: "gear-usbc-headlamp",
    orderIndex: 17,
    name: "USB-C Rechargeable Headlamp (with Red-Light Mode)",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 0.4,
    estimatedWeightGrams: 90,
    budgetPriceEur: 18,
    midRangePriceEur: 35,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=hoofdlamp+usb",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=hoofdlamp+usb",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Mandatory for 03:00 Bromo DIY crater walk, 00:30 Ijen climb, 02:00 Rinjani summit, Taman Negara night walk, and quiet dorm entry.",
    tripTags: ["Bromo", "Ijen", "Rinjani", "Taman Negara"],
  },
  {
    slug: "gear-earplugs-eyemask",
    orderIndex: 18,
    name: "Silicone Earplugs & Contoured Eye Mask",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 0.3,
    estimatedWeightGrams: 50,
    budgetPriceEur: 8,
    midRangePriceEur: 18,
    retailerName: "Kruidvat / Bol.com",
    purchaseUrl: "https://www.kruidvat.nl/search?q=oordoppen+slapen",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=slaapmasker+oordoppen",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Essential sleep insurance in social hostels, Sleeper Train #9, and Wanua Komodo Deck Class.",
    tripTags: ["Hostels", "Sleeper #9", "Komodo"],
  },
  {
    slug: "gear-bottle-collapsible-container",
    orderIndex: 19,
    name: "1L Reusable Water Bottle + Collapsible Silicone Food Container",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 1.5,
    estimatedWeightGrams: 300,
    budgetPriceEur: 15,
    midRangePriceEur: 30,
    retailerName: "Decathlon NL / Bol.com",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=drinkfles+1l",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=opvouwbaar+siliconen+bakje",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Hostel water refill stations + complies with updated Mount Rinjani zero-single-use-plastic & reusable container rules (collapsible saves 1.5 L vs rigid boxes).",
    tripTags: ["Rinjani", "Zero-Plastic"],
  },
  {
    slug: "gear-carabiners",
    orderIndex: 20,
    name: "Small Carabiners (2x)",
    category: "HOSTEL_EXPEDITION",
    estimatedVolumeLiters: 0.1,
    estimatedWeightGrams: 40,
    budgetPriceEur: 5,
    midRangePriceEur: 10,
    retailerName: "Decathlon NL / Bever",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=karabijnhaak",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=karabiner",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Clips muddy trail runners or dry bag to exterior pack daisy chain while airing out.",
    tripTags: ["40L Max"],
  },

  // 4. Electronics & Power
  {
    slug: "gear-gan-travel-adapter",
    orderIndex: 21,
    name: "Compact GaN Universal Travel Adapter (Multi-Port USB-C)",
    category: "ELECTRONICS",
    estimatedVolumeLiters: 0.6,
    estimatedWeightGrams: 180,
    budgetPriceEur: 25,
    midRangePriceEur: 45,
    retailerName: "Bol.com",
    purchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=wereldstekker+gan+usb+c",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Covers Thailand (A/B/C/O), Malaysia/Singapore (Type G), and Indonesia (C/F) in one single brick.",
    tripTags: ["Thailand", "Malaysia", "Singapore", "Indonesia"],
  },
  {
    slug: "gear-power-bank",
    orderIndex: 22,
    name: "10,000–20,000 mAh Power Bank",
    category: "ELECTRONICS",
    estimatedVolumeLiters: 0.8,
    estimatedWeightGrams: 320,
    budgetPriceEur: 20,
    midRangePriceEur: 45,
    retailerName: "Bol.com / Decathlon NL",
    purchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=powerbank+20000+mah",
    altPurchaseUrl: "https://www.decathlon.nl/search?Ntt=powerbank",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Cabin carry-on only (never checked). Keeps phone & headlamp topped up across 14h Sleeper #9, 3D2N Rinjani, and 4D3N Komodo boat.",
    tripTags: ["Flights", "Sleeper #9", "Rinjani", "Komodo"],
  },
  {
    slug: "gear-waterproof-phone-pouch",
    orderIndex: 23,
    name: "Waterproof Phone Pouch + Heavy-Duty Ziplock Bags",
    category: "ELECTRONICS",
    estimatedVolumeLiters: 0.2,
    estimatedWeightGrams: 60,
    budgetPriceEur: 8,
    midRangePriceEur: 15,
    retailerName: "Decathlon NL / Bol.com",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=waterdicht+telefoonhoesje",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=waterdicht+telefoonhoesje",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Double moisture protection for passport, bank cards, and phone during wet island transfers.",
    tripTags: ["Boats", "Pai", "Komodo"],
  },
  {
    slug: "gear-airalo-esim",
    orderIndex: 24,
    name: "Airalo Asialink 50 GB / 90-Day eSIM",
    category: "ELECTRONICS",
    estimatedVolumeLiters: 0,
    estimatedWeightGrams: 0,
    budgetPriceEur: 63.88,
    midRangePriceEur: 63.88,
    includedInMainBudget: true,
    retailerName: "Airalo",
    purchaseUrl: "https://www.airalo.com/asia-esim",
    linkStatus: "VERIFIED_PRODUCT_URL",
    whyNeededNote:
      "Already counted in €4,933.05 main trip budget (excluded from gear spend to avoid double-counting). Keeps Dutch physical SIM active for banking SMS 2FA.",
    tripTags: ["Included in Main Budget", "eSIM"],
  },

  // 5. Health, Toiletries & Finance
  {
    slug: "gear-deet-repellent",
    orderIndex: 25,
    name: "30–50% DEET Insect Repellent",
    category: "HEALTH_TOILETRIES",
    estimatedVolumeLiters: 0.5,
    estimatedWeightGrams: 150,
    budgetPriceEur: 12,
    midRangePriceEur: 15,
    retailerName: "Kruidvat / Bever",
    purchaseUrl: "https://www.kruidvat.nl/search?q=deet+50",
    altPurchaseUrl: "https://www.bever.nl/search.html?q=deet+50",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Daytime dengue vector protection across all 4 countries (Qdenga vaccine is restricted to prior-infected individuals in NL).",
    tripTags: ["Health", "Dengue", "Taman Negara"],
  },
  {
    slug: "gear-toiletry-solid-bars",
    orderIndex: 26,
    name: "Compact Hanging Toiletry Bag + Solid Shampoo/Soap Bars",
    category: "HEALTH_TOILETRIES",
    estimatedVolumeLiters: 2.0,
    estimatedWeightGrams: 350,
    budgetPriceEur: 18,
    midRangePriceEur: 30,
    retailerName: "Decathlon NL / Kruidvat",
    purchaseUrl: "https://www.decathlon.nl/search?Ntt=toilettas+ophangbaar",
    altPurchaseUrl: "https://www.kruidvat.nl/search?q=shampoo+bar",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Solid bars bypass airport 100 mL liquid restrictions and never leak inside a soft 40L pack.",
    tripTags: ["Flights", "Carry-On Only"],
  },
  {
    slug: "gear-reef-sunscreen-sunglasses",
    orderIndex: 27,
    name: "Reef-Safe SPF 50 Sunscreen & UV400 Sunglasses",
    category: "HEALTH_TOILETRIES",
    estimatedVolumeLiters: 0.8,
    estimatedWeightGrams: 200,
    budgetPriceEur: 15,
    midRangePriceEur: 25,
    retailerName: "Kruidvat / Decathlon NL",
    purchaseUrl: "https://www.kruidvat.nl/search?q=zonnebrand+spf+50+koraal",
    altPurchaseUrl: "https://www.decathlon.nl/search?Ntt=zonnebril+uv400",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote: "Non-whitening / reef-safe SPF 50 is expensive and scarce on Perhentian, Koh Tao, and Gili T.",
    tripTags: ["Islands", "Diving", "Komodo"],
  },
  {
    slug: "gear-mini-first-aid",
    orderIndex: 28,
    name: "Mini First-Aid Kit (Compeed, ORS, Loperamide, Ibuprofen, Wipes, Motion-Sickness Tabs)",
    category: "HEALTH_TOILETRIES",
    estimatedVolumeLiters: 1.0,
    estimatedWeightGrams: 200,
    budgetPriceEur: 18,
    midRangePriceEur: 25,
    retailerName: "Kruidvat / Bol.com",
    purchaseUrl: "https://www.kruidvat.nl/search?q=blarenpleisters+compeed+ors",
    altPurchaseUrl: "https://www.bol.com/nl/nl/s/?searchtext=reisapotheek+ehbo",
    linkStatus: "RETAILER_SEARCH_LINK",
    whyNeededNote:
      "Compeed for Rinjani blisters; motion-sickness tablets for Pai's 762 hairpin curves and choppy Penida/Komodo crossings.",
    tripTags: ["Health", "Rinjani", "Pai", "Boats"],
  },
  {
    slug: "gear-banking-cards",
    orderIndex: 29,
    name: "Fee-Free Visa Debit Card (Trade Republic / Wise) + Backup Mastercard (Revolut)",
    category: "FINANCE_DOCS",
    estimatedVolumeLiters: 0,
    estimatedWeightGrams: 20,
    budgetPriceEur: 0,
    midRangePriceEur: 10,
    retailerName: "Trade Republic / Wise",
    purchaseUrl: "https://traderepublic.com",
    altPurchaseUrl: "https://wise.com",
    linkStatus: "VERIFIED_PRODUCT_URL",
    whyNeededNote:
      "Visa debit saves 100 THB (~€2.72) on every Thai ATM withdrawal (250 THB Visa vs 350 THB Mastercard); always carry backup cards stored separately.",
    tripTags: ["Finance", "ATM Savings"],
  },
];

/**
 * Audited 6 "Leave at Home" exclusions to keep bag volume ≤40 L and weight ≤8.5–9.5 kg.
 */
export const FLAGSHIP_GEAR_EXCLUSIONS: SeedGearExclusionInput[] = [
  {
    slug: "excl-waterproof-hiking-boots",
    orderIndex: 1,
    itemName: "Heavy Waterproof Hiking Boots",
    reason: "Too bulky for a 40L clamshell, traps heat in tropical humidity, and takes days to dry once soaked.",
    insteadUse: "Breathable non-Gore-Tex trail running shoes (worn on transit days).",
  },
  {
    slug: "excl-camping-trekking-poles",
    orderIndex: 2,
    itemName: "Camping Gear & Trekking Poles",
    reason: "Adds dead weight for 74 non-trekking days across cities and islands.",
    insteadUse: "Included or cheaply rented directly at the Mount Rinjani trailhead.",
  },
  {
    slug: "excl-snorkel-mask-fins",
    orderIndex: 3,
    itemName: "Snorkel Mask & Fins",
    reason: "Fins consume 6–8 L inside a 40L cabin bag.",
    insteadUse: "Provided free on Koh Tao, Perhentian Kecil, Nusa Penida, Gili T, and Komodo boats.",
  },
  {
    slug: "excl-rigid-lunchbox",
    orderIndex: 4,
    itemName: "Rigid Plastic Lunchbox",
    reason: "Wastes 1.5–2 L of uncompressible interior bag volume.",
    insteadUse: "Collapsible silicone food container (meets Rinjani rules flat).",
  },
  {
    slug: "excl-thick-cotton-hoodie",
    orderIndex: 5,
    itemName: "Thick Cotton Hoodie",
    reason: "Consumes 5–6 L and stays damp & heavy in Southeast Asian humidity.",
    insteadUse: "Packable ultralight down/synthetic puffer (Decathlon MT100 class).",
  },
  {
    slug: "excl-fullsize-toiletries",
    orderIndex: 6,
    itemName: 'Full-Size Toiletries & "Just in Case" Clothes',
    reason: "Quickly pushes carry-on over the 7 kg AirAsia / 10 kg Scoot weight threshold.",
    insteadUse: "7-Eleven, Watsons, and Indomaret stock refills everywhere on the corridor.",
  },
];

/**
 * Idempotently seeds all 29 one-bag gear items and 6 exclusions for a Trip while
 * preserving user-edited status, tier, paid amounts, custom image/URL, and notes.
 */
export async function seedGear(prisma: PrismaClient, tripId: string): Promise<void> {
  const tripSlugRow = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { slug: true },
  });
  const isSeaFlagship = tripSlugRow?.slug === "sea-2027-solo";

  for (const item of FLAGSHIP_GEAR_ITEMS) {
    const slug = isSeaFlagship ? item.slug : `${tripSlugRow?.slug ?? tripId}--${item.slug}`;
    const existing = await prisma.gearItem.findUnique({ where: { slug } });

    if (!existing) {
      await prisma.gearItem.create({
        data: {
          tripId,
          slug,
          orderIndex: item.orderIndex,
          name: item.name,
          category: item.category,
          status: item.status ?? "TO_BUY",
          selectedTier: "BUDGET",
          quantity: item.quantity ?? 1,
          wornOnTransit: item.wornOnTransit ?? false,
          estimatedVolumeLiters: item.estimatedVolumeLiters,
          estimatedWeightGrams: item.estimatedWeightGrams,
          budgetPriceEur: item.budgetPriceEur,
          midRangePriceEur: item.midRangePriceEur,
          includedInMainBudget: item.includedInMainBudget ?? false,
          isEssential: item.isEssential ?? true,
          retailerName: item.retailerName,
          purchaseUrl: item.purchaseUrl,
          altPurchaseUrl: item.altPurchaseUrl ?? null,
          linkStatus: item.linkStatus,
          imageUrl: null,
          whyNeededNote: item.whyNeededNote,
          tripTags: JSON.stringify(item.tripTags),
          isUserCreated: false,
        },
      });
    } else if (!existing.isUserCreated) {
      await prisma.gearItem.update({
        where: { id: existing.id },
        data: {
          orderIndex: item.orderIndex,
          name: item.name,
          category: item.category,
          budgetPriceEur: item.budgetPriceEur,
          midRangePriceEur: item.midRangePriceEur,
          includedInMainBudget: item.includedInMainBudget ?? false,
          isEssential: item.isEssential ?? true,
          whyNeededNote: item.whyNeededNote,
          tripTags: JSON.stringify(item.tripTags),
          // Preserve user-selected status, selectedTier, actualPaidEur, wornOnTransit, custom URLs, imageUrl, notes
        },
      });
    }
  }

  for (const excl of FLAGSHIP_GEAR_EXCLUSIONS) {
    const slug = isSeaFlagship ? excl.slug : `${tripSlugRow?.slug ?? tripId}--${excl.slug}`;
    await prisma.gearExclusion.upsert({
      where: { slug },
      create: {
        tripId,
        slug,
        orderIndex: excl.orderIndex,
        itemName: excl.itemName,
        reason: excl.reason,
        insteadUse: excl.insteadUse,
      },
      update: {
        orderIndex: excl.orderIndex,
        itemName: excl.itemName,
        reason: excl.reason,
        insteadUse: excl.insteadUse,
      },
    });
  }
}
