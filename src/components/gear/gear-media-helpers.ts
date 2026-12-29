import { apiRequest } from "@/lib/api-client";

/**
 * Status banner message shown inside Gear modals after metadata lookup or upload.
 */
export interface GearActionStatus {
  ok: boolean;
  text: string;
}

/**
 * Fetches Open Graph metadata (`title`, `imageUrl`, `retailerName`) for a product URL
 * through the SSRF-safe `/api/gear/fetch-metadata` endpoint.
 */
export async function fetchGearProductMetadata(urlToFetch: string): Promise<{
  ok: boolean;
  status: GearActionStatus;
  title: string | null;
  imageUrl: string | null;
  retailerName: string;
}> {
  const result = await apiRequest<{
    title?: string | null;
    imageUrl?: string | null;
    retailerName?: string;
  }>("/api/gear/fetch-metadata", {
    method: "POST",
    body: { url: urlToFetch.trim() },
  });

  if (!result.ok) {
    return {
      ok: false,
      status: { ok: false, text: result.error || "Could not inspect product URL" },
      title: null,
      imageUrl: null,
      retailerName: "",
    };
  }

  const retailerName = result.data.retailerName ?? "";
  const imageUrl = result.data.imageUrl ?? null;
  return {
    ok: true,
    status: {
      ok: true,
      text: imageUrl
        ? `Fetched Open Graph photo & retailer (${retailerName || "retailer"}).`
        : `Detected retailer (${retailerName || "retailer"}), but no og:image found—upload or paste an image URL below.`,
    },
    title: result.data.title ?? null,
    imageUrl,
    retailerName,
  };
}

/**
 * Uploads a local product photo to `/api/gear/upload` and returns the stored path.
 */
export async function uploadGearLocalImage(file: File): Promise<{
  ok: boolean;
  imageUrl: string | null;
  status: GearActionStatus;
}> {
  const formData = new FormData();
  formData.append("file", file);

  const result = await apiRequest<{ imageUrl?: string }>("/api/gear/upload", {
    method: "POST",
    body: formData,
  });

  if (!result.ok || !result.data.imageUrl) {
    return {
      ok: false,
      imageUrl: null,
      status: { ok: false, text: result.error || "Upload failed" },
    };
  }

  return {
    ok: true,
    imageUrl: result.data.imageUrl,
    status: { ok: true, text: "Uploaded product photo to local storage." },
  };
}
