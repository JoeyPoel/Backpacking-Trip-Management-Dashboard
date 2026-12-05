import dns from "node:dns/promises";
import { NextResponse } from "next/server";
import { deriveRetailerName, isBlockedIpOrHost } from "@/lib/gear";
import { fetchGearMetadataSchema } from "@/lib/validations";

const MAX_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 6000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}

function extractMetaContent(html: string, attrNames: string[]): string | null {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrRegex = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
    const attrs: Record<string, string> = {};
    let m: RegExpExecArray | null = attrRegex.exec(tag);
    while (m !== null) {
      const key = (m[1] ?? "").toLowerCase();
      const val = m[2] ?? m[3] ?? m[4] ?? "";
      attrs[key] = val;
      m = attrRegex.exec(tag);
    }
    const keyVal = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (attrNames.includes(keyVal) && attrs.content) {
      return decodeHtmlEntities(attrs.content);
    }
  }
  return null;
}

function extractTitle(html: string): string | null {
  const ogTitle = extractMetaContent(html, ["og:title", "twitter:title"]);
  if (ogTitle) return ogTitle;
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch?.[1]) {
    return decodeHtmlEntities(titleMatch[1].replace(/\s+/g, " "));
  }
  return null;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are allowed");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs containing credentials are not permitted");
  }
  if (isBlockedIpOrHost(parsed.hostname)) {
    throw new Error("Blocked private or loopback destination");
  }

  const resolved = await dns.lookup(parsed.hostname, { all: true });
  if (!resolved.length) {
    throw new Error("Could not resolve target hostname");
  }
  for (const record of resolved) {
    if (isBlockedIpOrHost(record.address)) {
      throw new Error("Target resolves to a blocked private or loopback IP");
    }
  }
  return parsed;
}

async function readHtmlCapped(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      chunks.push(value);
      if (total >= MAX_BYTES) {
        await reader.cancel().catch((err: unknown) => {
          console.warn("Stream cancel warning:", err);
        });
        break;
      }
    }
  }

  const combined = new Uint8Array(Math.min(total, MAX_BYTES));
  let offset = 0;
  for (const chunk of chunks) {
    const take = Math.min(chunk.byteLength, combined.byteLength - offset);
    if (take <= 0) break;
    combined.set(chunk.subarray(0, take), offset);
    offset += take;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

/**
 * Safely fetches Open Graph product metadata (`og:image`, `og:title`, retailer name)
 * from a user-supplied shopping URL with SSRF, DNS-rebinding, timeout, and size protections.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsedBody = fetchGearMetadataSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Invalid product URL" }, { status: 400 });
    }

    let currentUrl = await assertSafePublicUrl(parsedBody.data.url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      let response: Response | null = null;
      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        response = await fetch(currentUrl.toString(), {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": "TripCommandCenterBot/1.0 (+https://localhost)",
            Accept: "text/html,application/xhtml+xml",
          },
        });

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) break;
          const nextUrl = new URL(location, currentUrl).toString();
          currentUrl = await assertSafePublicUrl(nextUrl);
          continue;
        }
        break;
      }

      if (!response) {
        return NextResponse.json({ error: "No response received from retailer" }, { status: 502 });
      }

      const contentType = response.headers.get("content-type") ?? "";
      const html = contentType.includes("text/html") || contentType.includes("xhtml")
        ? await readHtmlCapped(response)
        : "";

      const rawImage = extractMetaContent(html, [
        "og:image",
        "og:image:secure_url",
        "twitter:image",
        "twitter:image:src",
      ]);

      let resolvedImageUrl: string | null = null;
      if (rawImage) {
        try {
          const candidate = new URL(rawImage, currentUrl);
          if (
            (candidate.protocol === "https:" || candidate.protocol === "http:") &&
            !isBlockedIpOrHost(candidate.hostname)
          ) {
            resolvedImageUrl = candidate.toString();
          }
        } catch {
          resolvedImageUrl = null;
        }
      }

      const title = extractTitle(html);
      const retailerName = deriveRetailerName(currentUrl.hostname);

      return NextResponse.json({
        title,
        imageUrl: resolvedImageUrl,
        retailerName,
        hostname: currentUrl.hostname,
        finalUrl: currentUrl.toString(),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch product metadata";
    const isClientBlocked =
      message.includes("Blocked") ||
      message.includes("loopback") ||
      message.includes("credentials") ||
      message.includes("Only http://") ||
      message.includes("Invalid URL");
    if (!isClientBlocked) {
      console.error("POST /api/gear/fetch-metadata error:", error);
    }
    return NextResponse.json({ error: message }, { status: isClientBlocked ? 400 : 422 });
  }
}
