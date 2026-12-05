export const BASE_PATH = "/trip-management-dashboard";

/**
 * Prefixes local `/api/...` and `/images/...` paths with `BASE_PATH` (`/trip-management-dashboard`)
 * so client `fetch()`, raw `<a>` downloads, and `<Image>` assets resolve cleanly behind a subpath reverse proxy.
 * External `http(s)://`, `data:` URIs, and already-prefixed paths are returned unchanged.
 */
export function withBasePath(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (normalized === BASE_PATH || normalized.startsWith(`${BASE_PATH}/`)) {
    return normalized;
  }
  return `${BASE_PATH}${normalized}`;
}
