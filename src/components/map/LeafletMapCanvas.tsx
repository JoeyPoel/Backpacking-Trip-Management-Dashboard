"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MAP_LAYER_META, type MapLayerKeyValue } from "@/lib/kml-parser";

export interface LeafletPinInput {
  id: string;
  slug: string;
  layer: MapLayerKeyValue;
  name: string;
  description: string;
  lat: number;
  lng: number;
  countryCode: string | null;
  priceTier: string;
  priceLabel: string | null;
  isOffRoute: boolean;
  isOptional: boolean;
  status: "PLANNED" | "WISHLIST" | "VISITED" | "SKIPPED";
}

export interface LeafletRouteInput {
  id: string;
  slug: string;
  name: string;
  description: string;
  mode: "FLIGHT" | "BOAT" | "TRAIN" | "BUS" | "MOTO";
  colorHex: string;
  width: number;
  coordinates: Array<[number, number]>;
}

/**
 * Interactive Leaflet canvas rendering route polylines and divIcon markers with CartoDB Voyager tiles.
 * Must be loaded via `next/dynamic(..., { ssr: false })` inside a Client Component.
 */
export function LeafletMapCanvas({
  pins,
  routeLegs,
  showRoutes,
  selectedPinSlug,
  onSelectPin,
}: {
  pins: LeafletPinInput[];
  routeLegs: LeafletRouteInput[];
  showRoutes: boolean;
  selectedPinSlug: string | null;
  onSelectPin: (pin: LeafletPinInput) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const pinsLayerRef = useRef<L.LayerGroup | null>(null);
  const didFitBoundsRef = useRef(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [8.5, 107.0],
      zoom: 5,
      zoomControl: true,
      preferCanvas: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
      maxZoom: 19,
      subdomains: "abcd",
    }).addTo(map);

    routesLayerRef.current = L.layerGroup().addTo(map);
    pinsLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      routesLayerRef.current = null;
      pinsLayerRef.current = null;
      didFitBoundsRef.current = false;
    };
  }, []);

  // Render transport polylines
  useEffect(() => {
    const group = routesLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showRoutes) return;

    for (const leg of routeLegs) {
      if (leg.coordinates.length < 2) continue;
      // KML coordinates are [lng, lat] — convert to Leaflet [lat, lng]
      const latLngs: Array<[number, number]> = leg.coordinates.map(([lng, lat]) => [lat, lng]);
      const line = L.polyline(latLngs, {
        color: leg.colorHex || "#2563EB",
        weight: Math.max(2, Math.min(4.5, leg.width || 3)),
        opacity: leg.mode === "FLIGHT" ? 0.85 : 0.78,
        dashArray: leg.mode === "FLIGHT" ? "7 6" : leg.mode === "BOAT" ? "4 5" : undefined,
      });
      line.bindTooltip(
        `<div style="font-size:11px"><strong>${escapeHtml(leg.name)}</strong><br/><span>${leg.mode}</span></div>`,
        { sticky: true, direction: "top" },
      );
      line.addTo(group);
    }
  }, [routeLegs, showRoutes]);

  // Render markers
  useEffect(() => {
    const map = mapRef.current;
    const group = pinsLayerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const bounds: Array<[number, number]> = [];
    let focusCoord: [number, number] | null = null;

    for (const pin of pins) {
      const meta = MAP_LAYER_META[pin.layer] ?? MAP_LAYER_META.MAIN_STOPS;
      const isSelected = selectedPinSlug === pin.slug;
      const isMain = pin.layer === "MAIN_STOPS";
      const isVisited = pin.status === "VISITED";
      const isSkipped = pin.status === "SKIPPED";
      const size = isSelected ? 34 : isMain ? 26 : meta.isExtra ? 24 : 20;
      const bg = isVisited ? "#059669" : isSkipped ? "#78716C" : meta.colorHex;
      const ring = isSelected ? "0 0 0 4px rgba(28,25,23,0.35), 0 4px 12px rgba(0,0,0,0.3)" : "0 2px 6px rgba(0,0,0,0.22)";
      const opacity = isSkipped ? 0.55 : 1;

      const icon = L.divIcon({
        className: "sea-map-marker",
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #fff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;font-size:${isMain ? 12 : meta.isExtra ? 12 : 10}px;line-height:1;opacity:${opacity};transition:transform .15s;">${isMain ? "•" : meta.emoji}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([pin.lat, pin.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : isMain ? 400 : meta.isExtra ? 300 : 100,
      });

      marker.bindTooltip(
        `<div style="font-size:11px;max-width:220px;"><strong>${escapeHtml(pin.name)}</strong>${pin.priceLabel ? ` <span style="color:#b45309">(${escapeHtml(pin.priceLabel)})</span>` : ""}</div>`,
        { direction: "top", offset: [0, -Math.round(size / 2)] },
      );

      marker.on("click", () => {
        onSelectPin(pin);
      });

      marker.addTo(group);
      bounds.push([pin.lat, pin.lng]);
      if (isSelected) {
        focusCoord = [pin.lat, pin.lng];
      }
    }

    if (focusCoord) {
      map.flyTo(focusCoord, Math.max(map.getZoom(), 9), { duration: 0.6 });
    } else if (!didFitBoundsRef.current && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 7 });
      didFitBoundsRef.current = true;
    }
  }, [pins, selectedPinSlug, onSelectPin]);

  return (
    <div
      ref={containerRef}
      className="h-[580px] w-full rounded-2xl border border-stone-200 bg-stone-100 lg:h-[650px]"
    />
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
