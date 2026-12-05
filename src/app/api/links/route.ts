import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createLinkSchema } from "@/lib/validations";

/**
 * Lists all BookingLinks.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const links = await prisma.bookingLink.findMany({
      orderBy: [{ isOfficialGov: "desc" }, { category: "asc" }],
    });
    return NextResponse.json({ links });
  } catch (error: unknown) {
    console.error("GET /api/links error:", error);
    return NextResponse.json({ error: "Failed to load links" }, { status: 500 });
  }
}

/**
 * Creates a user-defined BookingLink.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const link = await prisma.bookingLink.create({
      data: {
        slug: `user-lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: parsed.data.title,
        url: parsed.data.url,
        category: parsed.data.category,
        countryCode: parsed.data.countryCode ?? null,
        isOfficialGov: parsed.data.isOfficialGov,
        scamWarning: parsed.data.scamWarning ?? null,
        whenToUse: parsed.data.whenToUse,
        notes: parsed.data.notes ?? null,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ link }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/links error:", error);
    return NextResponse.json({ error: "Failed to create link" }, { status: 500 });
  }
}
