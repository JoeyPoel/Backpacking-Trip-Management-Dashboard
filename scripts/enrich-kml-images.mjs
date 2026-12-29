import fs from "node:fs";

const DEFAULT_INPUT =
  "C:/Users/joeyw/Downloads/SEA-2027-Solo-100N-Samui-Andaman-All-In-One.kml";
const DEFAULT_OUTPUT =
  "C:/Users/joeyw/Downloads/SEA-2027-Solo-100N-With-Images.kml";
const CONCURRENCY = 1;
const REQUEST_DELAY_MS = 450;
const USER_AGENT =
  "SEA2027TripMap/1.0 (https://www.connectcultures.world; personal-trip-planner)";

/**
 * Escapes XML special characters so URLs placed inside `<value>` tags stay well-formed.
 */
function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Unescapes XML `&amp;` entities inside API URLs extracted from KML `<value>` tags.
 */
function decodeXmlUrl(value) {
  return value.replaceAll("&amp;", "&").trim();
}

/**
 * Fetches a Wikipedia page thumbnail URL with retry/backoff on HTTP 429 or 5xx errors.
 */
async function fetchThumbnailUrl(apiUrl, attempt = 1) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(apiUrl, {
      headers: { "User-Agent": USER_AGENT },
      signal: controller.signal,
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      const retryAfter = Number.parseInt(res.headers.get("retry-after") || "", 10);
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : attempt * 2500;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      return fetchThumbnailUrl(apiUrl, attempt + 1);
    }
    if (!res.ok) {
      console.warn(`HTTP ${res.status} for ${apiUrl}`);
      return null;
    }
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const first = pages[0];
    const thumb = first?.thumbnail?.source;
    if (typeof thumb !== "string" || !thumb.startsWith("https://")) return null;
    return thumb.split("?")[0];
  } catch (error) {
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return fetchThumbnailUrl(apiUrl, attempt + 1);
    }
    console.warn(`Fetch failed for ${apiUrl}:`, error instanceof Error ? error.message : error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Runs Wikipedia thumbnail lookups with bounded concurrency and in-memory deduplication.
 */
async function resolveAllThumbnails(uniqueUrls) {
  const cache = new Map();
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (cursor < uniqueUrls.length) {
      const idx = cursor;
      cursor += 1;
      const url = uniqueUrls[idx];
      if (!url) continue;
      const thumb = await fetchThumbnailUrl(url);
      cache.set(url, thumb);
      completed += 1;
      if (completed % 25 === 0 || completed === uniqueUrls.length) {
        console.log(`Progress: ${completed}/${uniqueUrls.length} unique Wikipedia queries`);
      }
      if (cursor < uniqueUrls.length) {
        await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MS));
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, uniqueUrls.length) }, () => worker());
  await Promise.all(workers);
  return cache;
}

/**
 * Reads a KML file, fetches verified Wikipedia thumbnail images for every `<Placemark>`
 * containing an `image_api_hint`, embeds `<img>` + `gx_media_links`, and writes the output KML.
 */
async function main() {
  const inputPath = process.argv[2] || DEFAULT_INPUT;
  const outputPath = process.argv[3] || DEFAULT_OUTPUT;

  const kml = fs.readFileSync(inputPath, "utf8");
  const placemarkRegex = /<Placemark>[\s\S]*?<\/Placemark>/g;
  const placemarks = kml.match(placemarkRegex) || [];

  const uniqueUrlsSet = new Set();
  for (const pm of placemarks) {
    const apiMatch = pm.match(/<Data name="image_api_hint"><value>(.*?)<\/value><\/Data>/);
    if (apiMatch?.[1]) {
      uniqueUrlsSet.add(decodeXmlUrl(apiMatch[1]));
    }
  }

  const uniqueUrls = Array.from(uniqueUrlsSet);
  console.log(
    `Input: ${inputPath}\nPlacemarks: ${placemarks.length} | Unique image_api_hint queries: ${uniqueUrls.length}`,
  );

  const thumbCache = await resolveAllThumbnails(uniqueUrls);

  let added = 0;
  let missing = 0;

  const updatedKml = kml.replace(placemarkRegex, (pm) => {
    const apiMatch = pm.match(/<Data name="image_api_hint"><value>(.*?)<\/value><\/Data>/);
    if (!apiMatch?.[1]) return pm;

    const apiUrl = decodeXmlUrl(apiMatch[1]);
    const imgUrl = thumbCache.get(apiUrl);
    if (!imgUrl) {
      missing += 1;
      return pm;
    }

    let updated = pm;
    if (/<description>[\s\S]*?<\/description>/.test(updated)) {
      updated = updated.replace(
        /<description>([\s\S]*?)<\/description>/,
        (_m, descBody) =>
          `<description><![CDATA[<img src="${imgUrl}" width="400" /><br/><p>${descBody}</p>]]></description>`,
      );
    } else {
      updated = updated.replace(
        /<\/name>/,
        `</name>\n        <description><![CDATA[<img src="${imgUrl}" width="400" />]]></description>`,
      );
    }

    if (
      updated.includes("</ExtendedData>") &&
      !updated.includes('name="gx_media_links"')
    ) {
      updated = updated.replace(
        /<\/ExtendedData>/,
        `  <Data name="gx_media_links"><value>${escapeXml(imgUrl)}</value></Data>\n        </ExtendedData>`,
      );
    }

    added += 1;
    return updated;
  });

  fs.writeFileSync(outputPath, updatedKml, "utf8");

  const outPlacemarks = (updatedKml.match(/<Placemark>/g) || []).length;
  const outMediaLinks = (updatedKml.match(/name="gx_media_links"/g) || []).length;

  console.log(`Done! Embedded verified images on ${added} markers (${missing} without thumbnail).`);
  console.log(`Output: ${outputPath}`);
  console.log(`Check: <Placemark>=${outPlacemarks}, gx_media_links=${outMediaLinks}`);
}

main().catch((error) => {
  console.error("KML image enrichment failed:", error);
  process.exitCode = 1;
});
