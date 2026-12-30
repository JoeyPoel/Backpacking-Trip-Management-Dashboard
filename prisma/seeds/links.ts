import type { LinkCategory, PrismaClient } from "@prisma/client";

/**
 * Seeds verified official government, transit, park & health URLs grounded in the Final Adjusted 100N Plan.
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
    { slug: "lnk-tdac", title: "Thailand Digital Arrival Card (TDAC)", url: "https://tdac.immigration.go.th/", category: "VISAS_ARRIVAL_CARDS", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: true, scamWarning: "Free official portal only — avoid paid lookalike sites!", whenToUse: "Submit ≤72h prior to BOTH Thai entries (Jul 3–5 & Sep 29–Oct 1)." },
    { slug: "lnk-sgac", title: "Singapore Arrival Card (SGAC)", url: "https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/sg-arrival-card-with-electronic-health-declaration", category: "VISAS_ARRIVAL_CARDS", countryCode: "SG", stageSlug: "stage-sg", isOfficialGov: true, scamWarning: "Free official portal only — avoid paid third-party sites!", whenToUse: "Submit TWICE: ≤3d before Jul 29 stay AND ≤3d before Aug 29 transit." },
    { slug: "lnk-id-evoa", title: "Indonesia Official 30d e-VOA (IDR 500k)", url: "https://evisa.imigrasi.go.id/", category: "VISAS_ARRIVAL_CARDS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: true, scamWarning: "Official Indonesian immigration portal — beware paid lookalikes!", whenToUse: "Apply for 29-day stay Aug 1–29 (zero extension needed!)." },
    { slug: "lnk-love-bali", title: "Love Bali Tourist Levy (IDR 150k)", url: "https://lovebali.baliprov.go.id/", category: "VISAS_ARRIVAL_CARDS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: true, scamWarning: "Official Bali provincial levy portal.", whenToUse: "Pay online before Aug 8 Ketapang→Gilimanuk ferry." },
    { slug: "lnk-kh-evisa", title: "Cambodia Official Stickerless e-Visa ($30)", url: "https://www.evisa.gov.kh/", category: "VISAS_ARRIVAL_CARDS", countryCode: "KH", stageSlug: "stage-kh", isOfficialGov: true, scamWarning: "Official Cambodian MFA e-Visa portal.", whenToUse: "Apply before Aug 30 arrival at Siem Reap (SAI)." },
    { slug: "lnk-kh-earrival", title: "Cambodia Free e-Arrival Card", url: "https://arrival.gov.kh/", category: "VISAS_ARRIVAL_CARDS", countryCode: "KH", stageSlug: "stage-kh", isOfficialGov: true, scamWarning: "Free official portal — avoid paid intermediaries.", whenToUse: "Submit ≤7d before Aug 30 arrival." },
    { slug: "lnk-la-ldif", title: "Laos Digital Immigration Form (LDIF)", url: "https://immigration.gov.la/", category: "VISAS_ARRIVAL_CARDS", countryCode: "LA", stageSlug: "stage-la", isOfficialGov: true, scamWarning: "Mandatory FREE form — submit TWICE!", whenToUse: "≤3d before Sep 25 arrival AND ≤3d before Oct 1 departure." },
    { slug: "lnk-nl-advisory", title: "NederlandWereldwijd Reisadvies", url: "https://www.nederlandwereldwijd.nl/reisadvies", category: "ADVISORIES_SAFETY", isOfficialGov: true, scamWarning: "Official Dutch government travel advisories.", whenToUse: "Pre-departure & live border/safety checks for all 6 countries." },
    { slug: "lnk-dticket", title: "SRT Official Rail Tickets (dticket)", url: "https://dticket.railway.co.th/", category: "TRAINS_BUSES", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: true, whenToUse: "SRT #85 South (T-30d ~Jun 10) & SRT #10 (T-90d ~Jul 13)." },
    { slug: "lnk-bromo", title: "Bromo Tengger Semeru Official e-Ticket", url: "https://bromotenggersemeru.id/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: true, scamWarning: "NO gate tickets sold — pre-book IDR 255k online!", whenToUse: "Pre-book for Fri Aug 6 King Kong Hill sunrise." },
    { slug: "lnk-borobudur", title: "Borobudur Structure Climb Tickets", url: "https://ticket.injourneydestination.id/en/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Pre-book IDR 455k structure climb for Tue Aug 3." },
    { slug: "lnk-rinjani-green", title: "Green Rinjani — e-Rinjani Permit Guide", url: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book shared 3D2N trek (Aug 20–23) w/ prior-hike proof." },
    { slug: "lnk-rinjani-tngr", title: "Rinjani National Park (TNGR Admin)", url: "https://www.rinjaninationalpark.id/tngr-admin", category: "PARKS_TICKETS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Official TNGR operator verification & medical rules." },
    { slug: "lnk-wanua", title: "Wanua Adventure Komodo 4D3N", url: "https://wanuaadventure.com/", category: "FERRIES_BOATS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Book Tue Aug 24 sailing (Kayangan Port; confirm SiOra registration)." },
    { slug: "lnk-ekajaya", title: "Bali Eka Jaya Fast Ferry", url: "https://www.ekajayafastferry.com/schedule.aspx", category: "FERRIES_BOATS", countryCode: "ID", stageSlug: "stage-id", isOfficialGov: false, whenToUse: "Padang Bai→Penida & DIRECT Penida→Gili T / Gili Air." },
    { slug: "lnk-lomprayah", title: "Lomprayah Catamarans", url: "https://www.lomprayah.com/", category: "FERRIES_BOATS", countryCode: "TH", stageSlug: "stage-th-south", isOfficialGov: false, whenToUse: "Donsak→Koh Tao & Koh Tao→Koh Phangan." },
    { slug: "lnk-enp", title: "Elephant Nature Park (Chiang Mai)", url: "https://www.elephantnaturepark.org/", category: "PARKS_TICKETS", countryCode: "TH", stageSlug: "stage-th-north", isOfficialGov: false, whenToUse: "Book hands-off ethical sanctuary 2–4w ahead." },
    { slug: "lnk-12go", title: "12Go Asia (Buses, Vans & Trains)", url: "https://12go.asia/en", category: "TRAINS_BUSES", isOfficialGov: false, whenToUse: "Giant Ibis, VIP cabin buses & regional transfers." },
    { slug: "lnk-ggd", title: "GGD / Travel Vaccination Reference", url: "https://www.ggdreisvaccinaties.nl/", category: "INSURANCE_HEALTH", isOfficialGov: false, whenToUse: "Reference alongside contracted Reisprik Hoorn booking." },
    { slug: "lnk-airalo", title: "Airalo Asia eSIM (€85 budgeted)", url: "https://www.airalo.com/asia-esim", category: "MONEY_ESIM", isOfficialGov: false, whenToUse: "Install Jul 3–5; keeps Dutch SIM active for banking 2FA." },
    { slug: "lnk-coolblue-bluebuilt", title: "Coolblue — BlueBuilt 20,000 mAh 45W (314 g)", url: "https://www.coolblue.nl/product/959639/bluebuilt-power-bank-20-000-met-snelladen-45-watt.html", category: "MONEY_ESIM", isOfficialGov: false, whenToUse: "Crisp factory Wh label for SIA/Scoot Jan 2027 >100 Wh rule." },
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
        sourceDoc: "SEA-2027-Final-Adjusted",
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
