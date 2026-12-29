const SNAPSHOT_KEY = "sea_road_snapshot_v1";
const PINNED_STOP_KEY = "sea_road_pinned_stop_v1";
const QUEUE_KEY = "sea_road_offline_queue_v1";

export interface OfflineQueuedAction {
  id: string;
  endpoint: string;
  method: "POST" | "PATCH";
  body: Record<string, unknown>;
  label: string;
  createdAt: string;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/**
 * Persists a JSON snapshot of the active trip's Road Mode payload in `localStorage` for offline use.
 */
export function saveRoadSnapshot<T>(tripSlug: string, payload: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      `${SNAPSHOT_KEY}:${tripSlug}`,
      JSON.stringify({ savedAt: new Date().toISOString(), payload }),
    );
  } catch (error: unknown) {
    console.error("Failed to save offline road snapshot:", error);
  }
}

/**
 * Reads the last saved offline Road Mode snapshot for a trip slug.
 */
export function loadRoadSnapshot<T>(tripSlug: string): { savedAt: string; payload: T } | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(`${SNAPSHOT_KEY}:${tripSlug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: string; payload?: T };
    if (!parsed || typeof parsed.savedAt !== "string" || parsed.payload === undefined) {
      return null;
    }
    return { savedAt: parsed.savedAt, payload: parsed.payload };
  } catch (error: unknown) {
    console.error("Failed to read offline road snapshot:", error);
    return null;
  }
}

/**
 * Reads the user's manually pinned stop slug for quick reopening on mobile.
 */
export function getPinnedStopSlug(tripSlug: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(`${PINNED_STOP_KEY}:${tripSlug}`);
  } catch (error: unknown) {
    console.error("Failed to read pinned stop:", error);
    return null;
  }
}

/**
 * Stores or clears the user's manually pinned stop slug.
 */
export function setPinnedStopSlug(tripSlug: string, slug: string | null): void {
  if (!isBrowser()) return;
  try {
    const key = `${PINNED_STOP_KEY}:${tripSlug}`;
    if (slug) window.localStorage.setItem(key, slug);
    else window.localStorage.removeItem(key);
  } catch (error: unknown) {
    console.error("Failed to save pinned stop:", error);
  }
}

/**
 * Reads pending offline mutations waiting to sync back to the server.
 */
export function getOfflineQueue(): OfflineQueuedAction[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineQueuedAction[]) : [];
  } catch (error: unknown) {
    console.error("Failed to read offline action queue:", error);
    return [];
  }
}

/**
 * Appends a mutation request to the offline sync queue when the traveler has no signal.
 */
export function enqueueOfflineAction(
  action: Omit<OfflineQueuedAction, "id" | "createdAt">,
): OfflineQueuedAction {
  const entry: OfflineQueuedAction = {
    ...action,
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  if (!isBrowser()) return entry;
  try {
    const next = [...getOfflineQueue(), entry];
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch (error: unknown) {
    console.error("Failed to enqueue offline action:", error);
  }
  return entry;
}

/**
 * Removes a single synced item from the offline outbox queue.
 */
export function removeOfflineQueueItem(id: string): void {
  if (!isBrowser()) return;
  try {
    const next = getOfflineQueue().filter((item) => item.id !== id);
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch (error: unknown) {
    console.error("Failed to remove offline queue item:", error);
  }
}

/**
 * Clears all pending offline mutations after a full sync.
 */
export function clearOfflineQueue(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(QUEUE_KEY);
  } catch (error: unknown) {
    console.error("Failed to clear offline queue:", error);
  }
}
