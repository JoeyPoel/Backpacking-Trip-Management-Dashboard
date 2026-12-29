"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Crosshair,
  ExternalLink,
  Hand,
  Lock,
  Map as MapIcon,
  Maximize2,
  Navigation,
  Settings2,
  WifiOff,
  X,
} from "lucide-react";
import {
  DEFAULT_MY_MAPS_MID,
  buildDirectionsUrl,
  buildMyMapsEmbedUrl,
  buildMyMapsViewerUrl,
  buildSpotEmbedUrl,
  extractMyMapsMid,
  getSavedMyMapsMid,
  setSavedMyMapsMid,
  type MapPointFocus,
} from "@/lib/map-links";
import { cn } from "@/lib/utils";

/**
 * Shared mobile-safe map embed supporting both Google My Maps full-route view (without `/u/0/`)
 * and street-level Spot Map view, with anti-scroll-trap shield, fullscreen modal, directions link,
 * editable My Maps ID, and clean offline coordinates fallback.
 */
export function RouteMapEmbed({
  focus = null,
  defaultMode = "route",
  heightClass = "h-[320px] sm:h-[420px]",
  isOffline = false,
  allowCustomMapUrl = true,
  forceMode,
}: {
  focus?: MapPointFocus | null;
  defaultMode?: "route" | "spot";
  heightClass?: string;
  isOffline?: boolean;
  allowCustomMapUrl?: boolean;
  forceMode?: { mode: "route" | "spot"; token: number } | null;
}) {
  const [mode, setMode] = useState<"route" | "spot">(defaultMode);
  const [centerOnFocus, setCenterOnFocus] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [myMapsMid, setMyMapsMid] = useState<string>(DEFAULT_MY_MAPS_MID);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);

  useEffect(() => {
    const saved = getSavedMyMapsMid();
    if (saved) setMyMapsMid(saved);
  }, []);

  useEffect(() => {
    if (forceMode) {
      setMode(forceMode.mode);
      if (forceMode.mode === "route") setCenterOnFocus(true);
    }
  }, [forceMode]);

  const hasCoords =
    focus?.lat != null &&
    focus?.lng != null &&
    Number.isFinite(focus.lat) &&
    Number.isFinite(focus.lng);

  const canShowSpot = Boolean(focus && (hasCoords || focus.address));
  const activeMode = mode === "spot" && canShowSpot ? "spot" : "route";

  const embedSrc =
    activeMode === "spot" && focus
      ? buildSpotEmbedUrl({
          lat: focus.lat,
          lng: focus.lng,
          address: focus.address,
          label: focus.title,
        })
      : buildMyMapsEmbedUrl(
          myMapsMid,
          centerOnFocus && hasCoords ? { lat: focus!.lat!, lng: focus!.lng!, zoom: 10 } : null,
        );

  const viewerUrl = buildMyMapsViewerUrl(myMapsMid);
  const directionsUrl = focus
    ? buildDirectionsUrl({
        lat: focus.lat,
        lng: focus.lng,
        address: focus.address,
        label: focus.title,
      })
    : viewerUrl;

  function handleSaveCustomMap(e: React.FormEvent): void {
    e.preventDefault();
    const parsed = extractMyMapsMid(urlInput);
    if (!parsed) {
      setSettingsMsg("Paste a valid Google My Maps link, <iframe>, or map ID.");
      return;
    }
    setSavedMyMapsMid(parsed);
    setMyMapsMid(parsed);
    setUrlInput("");
    setSettingsMsg("Updated! Showing your custom Google My Maps.");
    setSettingsOpen(false);
  }

  function handleResetMap(): void {
    setSavedMyMapsMid(null);
    setMyMapsMid(DEFAULT_MY_MAPS_MID);
    setUrlInput("");
    setSettingsMsg("Reset to default SEA 2027 map.");
    setSettingsOpen(false);
  }

  function handleCopyCoords(): void {
    if (!focus) return;
    const text =
      focus.address?.trim() ||
      (hasCoords ? `${focus.lat!.toFixed(5)}, ${focus.lng!.toFixed(5)}` : focus.title);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopiedCoords(true);
          window.setTimeout(() => setCopiedCoords(false), 1800);
        })
        .catch((err: unknown) => {
          console.error("Copy coords failed:", err);
        });
    }
  }

  const controlsBar = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMode("route")}
          className={cn(
            "inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
            activeMode === "route"
              ? "border-stone-900 bg-stone-900 text-white"
              : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
          )}
        >
          <MapIcon className="h-3.5 w-3.5" />
          Full Route
        </button>
        {canShowSpot ? (
          <button
            type="button"
            onClick={() => setMode("spot")}
            className={cn(
              "inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
              activeMode === "spot"
                ? "border-sky-700 bg-sky-700 text-white"
                : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
            )}
          >
            <Navigation className="h-3.5 w-3.5" />
            Spot Map
          </button>
        ) : null}
        {activeMode === "route" && hasCoords ? (
          <button
            type="button"
            onClick={() => setCenterOnFocus((v) => !v)}
            className={cn(
              "inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
              centerOnFocus
                ? "border-amber-600 bg-amber-100 text-amber-950"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100",
            )}
            title="Center My Maps embed on current stop"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {centerOnFocus ? "Centered" : "Center Here"}
          </button>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5">
        {focus ? (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-semibold text-white hover:bg-sky-800"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Directions</span>
          </a>
        ) : null}
        <a
          href={viewerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          title="Open full map in Google Maps"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Open</span>
        </a>
        {allowCustomMapUrl ? (
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((v) => !v);
              setSettingsMsg(null);
            }}
            className="inline-flex h-[34px] w-[34px] touch-manipulation items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            aria-label="Change Google My Maps URL"
            title="Change My Maps URL"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          className="inline-flex h-[34px] w-[34px] touch-manipulation items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
          aria-label="Open map fullscreen"
          title="Fullscreen map"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  const settingsBar = settingsOpen ? (
    <form
      onSubmit={handleSaveCustomMap}
      className="space-y-2 border-b border-stone-200 bg-amber-50/70 px-3 py-2.5 text-xs"
    >
      <p className="font-semibold text-stone-900">
        Update Google My Maps link (paste embed URL, viewer URL, iframe, or map ID):
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://www.google.com/maps/d/embed?mid=..."
          className="h-9 min-w-[200px] flex-1 rounded-xl border border-stone-300 bg-white px-3 text-xs text-stone-950 outline-none focus:border-stone-900"
        />
        <button
          type="submit"
          className="h-9 rounded-xl bg-stone-900 px-3 text-xs font-semibold text-white hover:bg-stone-800"
        >
          Save Map
        </button>
        {myMapsMid !== DEFAULT_MY_MAPS_MID ? (
          <button
            type="button"
            onClick={handleResetMap}
            className="h-9 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700"
          >
            Reset Default
          </button>
        ) : null}
      </div>
      {settingsMsg ? <p className="font-medium text-amber-900">{settingsMsg}</p> : null}
    </form>
  ) : null;

  const mapViewport = (isFullModal: boolean) => {
    if (isOffline) {
      return (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-2 bg-stone-100 px-6 text-center",
            isFullModal ? "h-[78vh]" : heightClass,
          )}
        >
          <WifiOff className="h-7 w-7 text-stone-500" />
          <p className="text-sm font-bold text-stone-900">Offline — Live map tiles paused</p>
          {focus ? (
            <>
              <p className="max-w-xs text-xs text-stone-700">
                {focus.title}
                {focus.address ? ` · ${focus.address}` : ""}
              </p>
              {hasCoords ? (
                <p className="font-mono text-xs font-semibold text-stone-800">
                  {focus.lat!.toFixed(5)}, {focus.lng!.toFixed(5)}
                </p>
              ) : null}
              <button
                type="button"
                onClick={handleCopyCoords}
                className="mt-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 text-xs font-semibold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedCoords ? "Copied!" : "Copy Coordinates / Address"}
              </button>
            </>
          ) : null}
        </div>
      );
    }

    const unlocked = isFullModal || interactive;

    return (
      <div className={cn("relative w-full bg-stone-100", isFullModal ? "h-[82vh]" : heightClass)}>
        <iframe
          key={embedSrc}
          src={embedSrc}
          title={focus ? `${focus.title} Map` : "Southeast Asia 2027 Solo Route Map"}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          className={cn(
            "h-full w-full border-0",
            unlocked ? "pointer-events-auto" : "pointer-events-none",
          )}
        />

        {/* Anti-scroll-trap overlay on mobile/inline view */}
        {!isFullModal && !interactive ? (
          <div
            onClick={() => setInteractive(true)}
            className="absolute inset-0 flex cursor-pointer items-end justify-end p-3"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setInteractive(true);
              }}
              className="inline-flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-full bg-stone-950/85 px-3.5 text-xs font-bold text-white shadow-lg backdrop-blur-sm"
            >
              <Hand className="h-3.5 w-3.5" />
              Tap to Pan / Zoom
            </button>
          </div>
        ) : null}

        {!isFullModal && interactive ? (
          <button
            type="button"
            onClick={() => setInteractive(false)}
            className="absolute bottom-3 right-3 inline-flex min-h-[36px] touch-manipulation items-center gap-1.5 rounded-full bg-stone-950/85 px-3 text-xs font-bold text-white shadow-lg backdrop-blur-sm"
          >
            <Lock className="h-3.5 w-3.5" />
            Lock Scroll
          </button>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-sm">
        {controlsBar}
        {settingsBar}
        {focus ? (
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 bg-white px-3 py-1.5 text-[11px]">
            <span className="truncate font-semibold text-stone-800">
              Showing: <span className="text-stone-950">{focus.title}</span>
            </span>
            {hasCoords ? (
              <span className="shrink-0 font-mono text-stone-500">
                {focus.lat!.toFixed(3)}, {focus.lng!.toFixed(3)}
              </span>
            ) : null}
          </div>
        ) : null}
        {mapViewport(false)}
      </div>

      {fullscreen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-stone-950/90 p-2 sm:p-4"
          onClick={() => setFullscreen(false)}
        >
          <div
            className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3 py-2">
              <div className="flex items-center gap-2 truncate text-xs font-bold text-stone-950">
                <MapIcon className="h-4 w-4 shrink-0 text-stone-700" />
                <span className="truncate">
                  {activeMode === "spot" && focus ? focus.title : "Full Route Map"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-stone-900 px-3 text-xs font-bold text-white"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            {controlsBar}
            {settingsBar}
            <div className="min-h-0 flex-1">{mapViewport(true)}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
