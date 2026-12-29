import type { LinkCategory, PrismaClient } from "@prisma/client";

/**
 * Seeds ONLY verified official URLs explicitly provided in Sections 6 & 7 of the trip bible.
 */
export async function seedLinks(
  prisma: PrismaClient,
  tripId: string,
  stageIds: Record<string, string>,
): Promise<void> {
  const links: Array<{
    slug: string;
    title: string;
    url: string;
    category: LinkCategory;
    countryCode?: string;
    stageSlug?: string;
    isOfficialGov: boolean;
    scamWarning?: string;
    whenToUse: string;
  }> = [
    { slug: "lnk-tdac", title: "Thailand Digital Arrival Card (TDAC)", url: "https://tdac.immigration.go.th/", category: "VISAS_ARRIVAL_CARDS", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: true, scamWarning: "Free official portal only — avoid paid lookalike sites!", whenToUse: "Submit 72h prior to BOTH Thai entries (Jul 3–5 & Oct 1–4)." },
    { slug: "lnk-sgac", title: "Singapore Arrival Card (SGAC)", url: "https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/sg-arrival-card-with-electronic-health-declaration", category: "VISAS_ARRIVAL_CARDS", countryCode: "SG", stageSlug: "stage-sg", isOfficialGov: true, scamWarning: "Free official portal only — avoid paid third-party sites!", whenToUse: "Submit 72h prior to Jul 22 arrival." },
    { slug: "lnk-id-evoa", title: "Indonesia Official e-VOA / C1 Visa", url: "https://evisa.imigrasi.go.id/", category: "VISAS_ARRIVAL_CARDS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: true, scamWarning: "Official Indonesian immigration portal — beware paid lookalikes!", whenToUse: "30d e-VOA (IDR 500k + Bali ext) or 60d C1 visa." },
    { slug: "lnk-love-bali", title: "Love Bali Tourist Levy", url: "https://lovebali.baliprov.go.id/", category: "VISAS_ARRIVAL_CARDS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: true, scamWarning: "Official Bali provincial levy portal (IDR 150k).", whenToUse: "Pay before entering Bali." },
    { slug: "lnk-mdac", title: "Malaysia Digital Arrival Card (MDAC)", url: "https://imigresen-online.imi.gov.my/mdac/main", category: "VISAS_ARRIVAL_CARDS", countryCode: "MY", isOfficialGov: true, scamWarning: "Free official portal — only needed if exiting Flight #4 into KL.", whenToUse: "72h prior if entering Malaysia landside." },
    { slug: "lnk-nl-advisory", title: "NederlandWereldwijd Reisadvies", url: "https://www.nederlandwereldwijd.nl/reisadvies", category: "ADVISORIES_SAFETY", isOfficialGov: true, scamWarning: "Official Dutch government travel advisories.", whenToUse: "Pre-departure & on-the-road safety check for all 6 countries." },
    { slug: "lnk-dticket", title: "SRT Official Rail Tickets (dticket)", url: "https://dticket.railway.co.th/", category: "TRAINS_BUSES", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: true, whenToUse: "SRT Sleeper South (opens Apr 11 T-90d) & Sleeper #10 (Oct 11)." },
    { slug: "lnk-ggd", title: "GGD Reisvaccinaties", url: "https://www.ggdreisvaccinaties.nl/", category: "INSURANCE_HEALTH", isOfficialGov: false, whenToUse: "Book DTP, Hep A, Typhoid (& optional Rabies) May 2027." },
    { slug: "lnk-airalo", title: "Airalo Asialink 50 GB / 90d eSIM", url: "https://www.airalo.com/asia-esim", category: "MONEY_ESIM", isOfficialGov: false, whenToUse: "Install Jul 3–5; keeps Dutch SIM active for banking 2FA." },
    { slug: "lnk-rinjani-green", title: "Green Rinjani — e-Rinjani Permit Guide", url: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book licensed Mount Rinjani 3D2N trek (Aug 19–22)." },
    { slug: "lnk-rinjani-tngr", title: "Rinjani National Park (TNGR Admin)", url: "https://www.rinjaninationalpark.id/tngr-admin", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Official TNGR operator verification & rules." },
    { slug: "lnk-wanua", title: "Wanua Adventure Komodo 4D3N", url: "https://wanuaadventure.com/", category: "FERRIES_BOATS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book Tue Aug 24 sailing (Kayangan Port → Labuan Bajo)." },
    { slug: "lnk-borobudur", title: "Borobudur Structure Climb Tickets", url: "https://ticket.injourneydestination.id/en/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book 1–2w ahead for Tue Jul 27 climb." },
    { slug: "lnk-bromo", title: "Bromo Tengger Semeru e-Ticket", url: "https://bromotenggersemeru.org/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book 1–2w ahead for Jul 29–30 sunrise." },
    { slug: "lnk-enp", title: "Elephant Nature Park (Chiang Mai)", url: "https://www.elephantnaturepark.org/", category: "PARKS_TICKETS", countryCode: "TH", stageSlug: "stage-th-north", isOfficialGov: false, whenToUse: "Book hands-off ethical sanctuary (3,500 THB) 2–3w ahead." },
    { slug: "lnk-lomprayah", title: "Lomprayah Catamarans", url: "https://www.lomprayah.com/", category: "FERRIES_BOATS", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: false, whenToUse: "Donsak→Koh Tao, Koh Tao→Koh Phangan & Koh Samui ferries." },
    { slug: "lnk-ekajaya", title: "Bali Eka Jaya Fast Ferry", url: "https://www.ekajayafastferry.com/schedule.aspx", category: "FERRIES_BOATS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Padang Bai→Nusa Penida & DIRECT Penida→Gili Trawangan." },
    { slug: "lnk-12go", title: "12Go Asia (Buses & Trains)", url: "https://12go.asia/en", category: "TRAINS_BUSES", isOfficialGov: false, whenToUse: "Book regional buses/vans 1–3d ahead across TH/KH/VN/LA." },
    { slug: "lnk-coolblue-bluebuilt", title: "Coolblue — BlueBuilt Power Bank 20,000 mAh 45W", url: "https://www.coolblue.nl/product/959639/bluebuilt-power-bank-20-000-met-snelladen-45-watt.html", category: "MONEY_ESIM", isOfficialGov: false, whenToUse: "Wishlist item: €34,99 (314g, 45W in/out)." },
  ];

  for (const l of links) {
    await prisma.bookingLink.upsert({
      where: { slug: l.slug },
      create: {
        tripId,
        slug: l.slug,
        title: l.title,
        url: l.url,
        category: l.category,
        countryCode: l.countryCode ?? null,
        stageId: l.stageSlug ? (stageIds[l.stageSlug] ?? null) : null,
        isOfficialGov: l.isOfficialGov,
        scamWarning: l.scamWarning ?? null,
        whenToUse: l.whenToUse,
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        title: l.title,
        url: l.url,
        category: l.category,
        countryCode: l.countryCode ?? null,
        stageId: l.stageSlug ? (stageIds[l.stageSlug] ?? null) : null,
        isOfficialGov: l.isOfficialGov,
        scamWarning: l.scamWarning ?? null,
        whenToUse: l.whenToUse,
      },
    });
  }
}
