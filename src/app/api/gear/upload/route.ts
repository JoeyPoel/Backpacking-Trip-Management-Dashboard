import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/**
 * Handles local product photo/screenshot upload saved cleanly under `public/uploads/gear/`.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (process.env.VERCEL) {
    return NextResponse.json(
      {
        error:
          "Local file uploads are unavailable on Vercel serverless storage. Paste a direct image URL or use Fetch on a product link.",
      },
      { status: 422 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Use JPEG, PNG, WebP, or AVIF." },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 5 MB." },
        { status: 400 },
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "gear");
    await fs.mkdir(uploadDir, { recursive: true });

    const safeFilename = `gear-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const targetPath = path.join(uploadDir, safeFilename);
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, bytes);

    return NextResponse.json(
      {
        imageUrl: `/api/gear/uploads/${safeFilename}`,
        publicPath: `/uploads/gear/${safeFilename}`,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("POST /api/gear/upload error:", error);
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (code === "EROFS" || code === "EACCES") {
      return NextResponse.json(
        {
          error:
            "Read-only serverless filesystem cannot store local uploads. Paste a direct image URL or use Fetch on a product link.",
        },
        { status: 422 },
      );
    }
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
