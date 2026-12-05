import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const EXT_CONTENT_TYPE: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

/**
 * Safely serves uploaded gear images stored in `public/uploads/gear/` across dev & prod builds.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
): Promise<NextResponse> {
  try {
    const { filename } = await context.params;
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = EXT_CONTENT_TYPE[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Unsupported image extension" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), "public", "uploads", "gear", filename);
    const data = await fs.readFile(filePath);

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error: unknown) {
    console.error("GET /api/gear/uploads/[filename] error:", error);
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
