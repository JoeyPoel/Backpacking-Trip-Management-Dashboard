import fs from "node:fs";

const SRC_PATH = "C:/Users/joeyw/Downloads/SEA-2027-Solo-100N-With-Images.kml";
const DST_PATH = "public/maps/SEA-2027-Solo-100N-Andaman-All-In-One.kml";

function decodeXml(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .trim();
}

function escapeXml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function normalizeName(s) {
  return decodeXml(s)
    .replace(/^\d+\.\s*/, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Strips Wikimedia `?utm_source=...` query parameters from the enriched KML and transfers
 * verified `gx_media_links` URLs onto matching pins in the bundled 100N Andaman KML.
 */
function main() {
  // 1. Strip ?utm_source=... from Downloads With-Images KML
  let srcKml = fs.readFileSync(SRC_PATH, "utf8");
  srcKml = srcKml.replace(
    /(https:\/\/thumb\.wikimedia\.org\/[^"&<\s]+?)\?utm_source=[^"&<\s]+/g,
    "$1",
  );
  fs.writeFileSync(SRC_PATH, srcKml, "utf8");

  // 2. Collect verified image URLs by normalized name and coordinates
  const pmRegex = /<Placemark>[\s\S]*?<\/Placemark>/g;
  const srcItems = [];
  for (const pm of srcKml.match(pmRegex) || []) {
    if (!pm.includes("<Point>")) continue;
    const imgMatch = pm.match(/<Data name="gx_media_links"><value>(.*?)<\/value><\/Data>/);
    if (!imgMatch?.[1]) continue;
    const imgUrl = decodeXml(imgMatch[1]).split("?")[0];
    if (!imgUrl.startsWith("https://")) continue;

    const nameMatch = pm.match(/<name>([\s\S]*?)<\/name>/);
    const coordMatch = pm.match(/<Point><coordinates>\s*([^<\s]+)/);
    if (!nameMatch?.[1] || !coordMatch?.[1]) continue;

    const [lng, lat] = coordMatch[1].split(",").map(Number);
    srcItems.push({
      raw: decodeXml(nameMatch[1]).replace(/^\d+\.\s*/, "").toLowerCase(),
      norm: normalizeName(nameMatch[1]),
      lat,
      lng,
      imgUrl,
    });
  }

  const byRaw = new Map(srcItems.map((x) => [x.raw, x.imgUrl]));
  const byNorm = new Map(srcItems.map((x) => [x.norm, x.imgUrl]));

  // 3. Inject verified images into bundled KML
  const dstKml = fs.readFileSync(DST_PATH, "utf8");
  let totalPoints = 0;
  let matchedByName = 0;
  let matchedByCoord = 0;

  const updatedDst = dstKml.replace(pmRegex, (pm) => {
    if (!pm.includes("<Point>")) return pm;
    totalPoints += 1;

    const nameMatch = pm.match(/<name>([\s\S]*?)<\/name>/);
    const coordMatch = pm.match(/<Point><coordinates>\s*([^<\s]+)/);
    if (!nameMatch?.[1] || !coordMatch?.[1]) return pm;

    const rawKey = decodeXml(nameMatch[1]).replace(/^\d+\.\s*/, "").toLowerCase();
    const normKey = normalizeName(nameMatch[1]);
    let imgUrl = byRaw.get(rawKey) ?? byNorm.get(normKey) ?? null;

    if (imgUrl) {
      matchedByName += 1;
    } else {
      const [lng, lat] = coordMatch[1].split(",").map(Number);
      let best = null;
      let bestDist = 0.8;
      for (const item of srcItems) {
        const d = distanceKm(lat, lng, item.lat, item.lng);
        if (d <= bestDist) {
          bestDist = d;
          best = item;
        }
      }
      if (best) {
        imgUrl = best.imgUrl;
        matchedByCoord += 1;
      }
    }

    if (!imgUrl) return pm;

    let out = pm;
    if (!out.includes("<img ")) {
      out = out.replace(
        /<description>([\s\S]*?)<\/description>/,
        (_m, desc) =>
          `<description><![CDATA[<img src="${imgUrl}" width="400" /><br/><p>${desc}</p>]]></description>`,
      );
    }

    if (out.includes("</ExtendedData>") && !out.includes('name="gx_media_links"')) {
      out = out.replace(
        /<\/ExtendedData>/,
        `  <Data name="gx_media_links"><value>${escapeXml(imgUrl)}</value></Data>\n        </ExtendedData>`,
      );
    } else if (!out.includes("<ExtendedData>")) {
      out = out.replace(
        /<Point>/,
        `<ExtendedData>\n          <Data name="gx_media_links"><value>${escapeXml(imgUrl)}</value></Data>\n        </ExtendedData>\n        <Point>`,
      );
    }

    return out;
  });

  fs.writeFileSync(DST_PATH, updatedDst, "utf8");
  const finalLinks = (updatedDst.match(/name="gx_media_links"/g) || []).length;
  console.log(
    `Synced images into ${DST_PATH}: ${totalPoints} points | byName=${matchedByName} | byCoord=${matchedByCoord} | gx_media_links=${finalLinks}`,
  );
  console.log(`Cleaned UTM params from ${SRC_PATH} (${srcItems.length} source image URLs).`);
}

main();
