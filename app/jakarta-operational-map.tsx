"use client";

import { useEffect, useRef, useState } from "react";

export type JakartaRegionSummary = {
  city: string;
  total: number;
  active: number;
  openReports: number;
};

type AdministrativeFeature = {
  type?: string;
  properties?: Record<string, unknown>;
};

type FeatureCollectionLike = {
  type?: string;
  features?: AdministrativeFeature[];
};

type MapStyle = Record<string, string | number>;

type LeafletLayer = {
  addTo(map: LeafletMap): LeafletLayer;
  bindTooltip(content: string, options?: Record<string, unknown>): LeafletLayer;
  on(event: string, handler: () => void): LeafletLayer;
  setStyle(style: MapStyle): LeafletLayer;
};

type LeafletGeoLayer = LeafletLayer & {
  getBounds(): unknown;
};

type LeafletMap = {
  setView(center: [number, number], zoom: number): LeafletMap;
  fitBounds(bounds: unknown, options?: Record<string, unknown>): LeafletMap;
  invalidateSize(): LeafletMap;
  remove(): void;
};

type LeafletApi = {
  map(element: HTMLElement, options?: Record<string, unknown>): LeafletMap;
  tileLayer(url: string, options?: Record<string, unknown>): LeafletLayer;
  geoJSON(
    data: FeatureCollectionLike,
    options: {
      style: (feature?: AdministrativeFeature) => MapStyle;
      onEachFeature: (feature: AdministrativeFeature, layer: LeafletLayer) => void;
    },
  ): LeafletGeoLayer;
  control: {
    zoom(options?: Record<string, unknown>): { addTo(map: LeafletMap): void };
  };
};

declare global {
  interface Window {
    L?: LeafletApi;
  }
}

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
const BIG_BOUNDARY_QUERY =
  "https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_KABKOTA_AR/MapServer/0/query" +
  "?where=WADMPR%20LIKE%20%27%25Jakarta%25%27%20AND%20WADMKK%20IS%20NOT%20NULL%20AND%20WADMKC%20IS%20NULL" +
  "&outFields=WADMKK,WADMPR&returnGeometry=true&outSR=4326&f=geojson";

const regionColors = ["#e5edf5", "#d8e5ef", "#c9dce9", "#b9d0e2", "#a9c4d9"];

function resolveCity(properties: Record<string, unknown> | undefined) {
  const name = String(properties?.WADMKK ?? properties?.wadmkk ?? properties?.NAMOBJ ?? "");
  const normalized = name.toLocaleLowerCase("id-ID");
  if (normalized.includes("kepulauan seribu")) return "Kepulauan Seribu";
  for (const city of ["Pusat", "Utara", "Barat", "Selatan", "Timur"]) {
    if (normalized.includes("jakarta " + city.toLocaleLowerCase("id-ID"))) return "Jakarta " + city;
  }
  return "";
}

function loadLeaflet() {
  return new Promise<LeafletApi>((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }

    let stylesheet = document.getElementById("bsnpg-leaflet-css") as HTMLLinkElement | null;
    if (!stylesheet) {
      stylesheet = document.createElement("link");
      stylesheet.id = "bsnpg-leaflet-css";
      stylesheet.rel = "stylesheet";
      stylesheet.href = LEAFLET_CSS;
      document.head.appendChild(stylesheet);
    }

    const existing = document.getElementById("bsnpg-leaflet-js") as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");
    const onReady = () => window.L ? resolve(window.L) : reject(new Error("Pustaka peta tidak tersedia."));
    const onError = () => reject(new Error("Pustaka peta gagal dimuat. Periksa koneksi internet."));
    script.addEventListener("load", onReady, { once: true });
    script.addEventListener("error", onError, { once: true });
    if (!existing) {
      script.id = "bsnpg-leaflet-js";
      script.src = LEAFLET_JS;
      script.async = true;
      document.body.appendChild(script);
    } else if (window.L) {
      onReady();
    }
  });
}

export function JakartaOperationalMap({
  citySummary,
  selectedCity,
  onSelectCity,
}: {
  citySummary: JakartaRegionSummary[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
}) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const polygonLayers = useRef<Record<string, LeafletLayer>>({});
  const boundsRef = useRef<unknown>(null);
  const selectCityRef = useRef(onSelectCity);
  const summaryRef = useRef(citySummary);
  const [status, setStatus] = useState("Menyiapkan peta wilayah…");
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    selectCityRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    summaryRef.current = citySummary;
  }, [citySummary]);

  useEffect(() => {
    let active = true;
    let map: LeafletMap | null = null;

    async function initializeMap() {
      try {
        const L = await loadLeaflet();
        if (!active || !mapElement.current) return;

        map = L.map(mapElement.current, {
          zoomControl: false,
          scrollWheelZoom: true,
          preferCanvas: true,
          minZoom: 8,
          maxZoom: 18,
        });
        mapRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
        }).addTo(map);
        L.control.zoom({ position: "topright" }).addTo(map);
        map.setView([-6.18, 106.83], 10);

        const response = await fetch(BIG_BOUNDARY_QUERY, { headers: { Accept: "application/geo+json, application/json" } });
        if (!response.ok) throw new Error("Layanan batas wilayah BIG merespons HTTP " + response.status + ".");
        const collection = await response.json() as FeatureCollectionLike;
        const features = (collection.features ?? []).filter((feature) => Boolean(resolveCity(feature.properties)));
        if (!features.length) throw new Error("Batas enam wilayah administrasi Jakarta belum dapat dimuat dari layanan BIG.");

        const filteredCollection: FeatureCollectionLike = { type: "FeatureCollection", features };
        const regionLayer = L.geoJSON(filteredCollection, {
          style: (feature) => {
            const city = resolveCity(feature?.properties);
            const summary = summaryRef.current.find((item) => item.city === city);
            const max = Math.max(1, ...summaryRef.current.map((item) => item.total));
            const intensity = summary ? Math.min(regionColors.length - 1, Math.floor((summary.total / max) * (regionColors.length - 1))) : 0;
            return {
              color: "#496782",
              weight: 1.4,
              opacity: 0.9,
              fillColor: regionColors[intensity],
              fillOpacity: summary?.total ? 0.58 : 0.26,
            };
          },
          onEachFeature: (feature, layer) => {
            const city = resolveCity(feature.properties);
            const summary = summaryRef.current.find((item) => item.city === city);
            const count = summary?.total ?? 0;
            layer.bindTooltip(
              city + " · " + count.toLocaleString("id-ID") + " saksi demo",
              { permanent: true, direction: "center", className: "jakarta-boundary-label", opacity: 0.95 },
            );
            layer.on("click", () => selectCityRef.current(city));
            polygonLayers.current[city] = layer;
          },
        });
        regionLayer.addTo(map);
        boundsRef.current = regionLayer.getBounds();
        map.fitBounds(boundsRef.current, { padding: [28, 28], maxZoom: 10 });
        setStatus(features.length + " wilayah administrasi termuat dari BIG");
      } catch (error) {
        if (active) {
          setMapError(error instanceof Error ? error.message : "Peta wilayah tidak dapat dimuat.");
          setStatus("Basemap tersedia; batas wilayah belum termuat.");
        }
      }
    }

    void initializeMap();

    const resizeObserver = mapElement.current
      ? new ResizeObserver(() => mapRef.current?.invalidateSize())
      : null;
    if (mapElement.current && resizeObserver) resizeObserver.observe(mapElement.current);

    return () => {
      active = false;
      resizeObserver?.disconnect();
      map?.remove();
      mapRef.current = null;
      polygonLayers.current = {};
    };
  }, []);

  useEffect(() => {
    const max = Math.max(1, ...citySummary.map((item) => item.total));
    for (const [city, layer] of Object.entries(polygonLayers.current)) {
      const summary = citySummary.find((item) => item.city === city);
      const intensity = summary ? Math.min(regionColors.length - 1, Math.floor((summary.total / max) * (regionColors.length - 1))) : 0;
      const selected = selectedCity === city;
      layer.setStyle({
        color: selected ? "#a77b1e" : "#496782",
        weight: selected ? 3 : 1.4,
        opacity: 0.95,
        fillColor: selected ? "#d7b653" : regionColors[intensity],
        fillOpacity: selected ? 0.78 : summary?.total ? 0.58 : 0.26,
      });
      if (layer.bindTooltip) {
        layer.bindTooltip(
          city + " · " + (summary?.total ?? 0).toLocaleString("id-ID") + " saksi demo",
          { permanent: true, direction: "center", className: "jakarta-boundary-label", opacity: 0.95 },
        );
      }
    }
  }, [citySummary, selectedCity]);

  function showAllRegions() {
    onSelectCity("");
    if (mapRef.current && boundsRef.current) {
      mapRef.current.fitBounds(boundsRef.current, { padding: [28, 28], maxZoom: 10 });
    }
  }

  return (
    <div className="jakarta-map-module">
      <div className="jakarta-map-status">
        <span><i />{status}</span>
        <button type="button" onClick={showAllRegions} disabled={!selectedCity}>Tampilkan semua DKI</button>
      </div>
      <div className="jakarta-map-canvas jakarta-leaflet-canvas" ref={mapElement} aria-label="Peta interaktif enam wilayah administrasi DKI Jakarta" />
      {mapError && <p className="jakarta-map-error" role="status">{mapError} Pilihan wilayah tetap tersedia pada daftar di samping.</p>}
      <div className="jakarta-map-legend">
        <span><i className="is-selected" />Wilayah dipilih</span>
        <span><i className="is-data" />Jumlah profil saksi demo</span>
        <span><i className="is-empty" />Belum ada profil</span>
      </div>
    </div>
  );
}
