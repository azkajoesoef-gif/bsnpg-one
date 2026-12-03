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
const cityColors: Record<string, string> = {
  "Kepulauan Seribu": "#a9c9d2",
  "Jakarta Utara": "#a9c4d7",
  "Jakarta Barat": "#b9cfbe",
  "Jakarta Pusat": "#d2c3d9",
  "Jakarta Selatan": "#ddc99f",
  "Jakarta Timur": "#b8c5d9",
};

function resolveCity(properties: Record<string, unknown> | undefined) {
  const name = String(properties?.wadmkk ?? properties?.WADMKK ?? "");
  const normalized = name.toLocaleLowerCase("id-ID");
  if (normalized.includes("kepulauan seribu") || normalized.includes("kep. seribu")) return "Kepulauan Seribu";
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
  const polygonLayers = useRef<Record<string, LeafletLayer[]>>({});
  const boundsRef = useRef<unknown>(null);
  const selectCityRef = useRef(onSelectCity);
  const selectedCityRef = useRef(selectedCity);
  const [status, setStatus] = useState("Menyiapkan peta wilayah…");
  const [mapError, setMapError] = useState("");
  const [selectedArea, setSelectedArea] = useState("");

  useEffect(() => {
    selectCityRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    selectedCityRef.current = selectedCity;
  }, [selectedCity]);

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

        const response = await fetch("/map-data/jakarta-boundaries", {
          headers: { Accept: "application/geo+json, application/json" },
        });
        if (!response.ok) throw new Error("Layanan peta internal merespons HTTP " + response.status + ".");
        const collection = await response.json() as FeatureCollectionLike;
        const features = (collection.features ?? []).filter((feature) => Boolean(resolveCity(feature.properties)));
        const loadedCities = new Set(features.map((feature) => resolveCity(feature.properties)));
        if (!features.length || loadedCities.size < 6) {
          const sourceCityNames = [...new Set(features.map((feature) => String(
            feature.properties?.wadmkk ?? feature.properties?.WADMKK ?? "atribut wadmkk tidak tersedia",
          )))];
          throw new Error(
            "Data batas kelurahan belum memuat enam wilayah administrasi Jakarta. " +
            "Nilai atribut kota dari sumber: " + sourceCityNames.slice(0, 12).join(" | "),
          );
        }

        const filteredCollection: FeatureCollectionLike = { type: "FeatureCollection", features };
        const regionLayer = L.geoJSON(filteredCollection, {
          style: (feature) => {
            const city = resolveCity(feature?.properties);
            return {
              color: "#ffffff",
              weight: 0.8,
              opacity: 0.9,
              fillColor: cityColors[city] ?? "#d8e2eb",
              fillOpacity: 0.48,
            };
          },
          onEachFeature: (feature, layer) => {
            const properties = feature.properties ?? {};
            const city = resolveCity(properties);
            const village = String(properties.wadmkd ?? properties.WADMKD ?? "");
            const district = String(properties.wadmkc ?? properties.WADMKC ?? "");
            const label = [village, district, city].filter(Boolean).join(" · ");
            layer.bindTooltip(label || city, {
              sticky: true,
              direction: "top",
              className: "jakarta-boundary-label",
              opacity: 0.98,
            });
            layer.on("click", () => {
              if (selectedCityRef.current === city) {
                setSelectedArea("");
                selectCityRef.current("");
              } else {
                setSelectedArea([village, district].filter(Boolean).join(" · "));
                selectCityRef.current(city);
              }
            });
            polygonLayers.current[city] = [...(polygonLayers.current[city] ?? []), layer];
          },
        });
        regionLayer.addTo(map);
        boundsRef.current = regionLayer.getBounds();
        map.fitBounds(boundsRef.current, { padding: [28, 28], maxZoom: 11 });
        setStatus(features.length.toLocaleString("id-ID") + " batas kelurahan · 6 wilayah administrasi");
      } catch (error) {
        if (active) {
          setMapError(error instanceof Error ? error.message : "Peta wilayah tidak dapat dimuat.");
          setStatus("Basemap tersedia; batas administrasi belum termuat.");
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
    for (const [city, layers] of Object.entries(polygonLayers.current)) {
      const selected = selectedCity === city;
      const dimmed = Boolean(selectedCity) && !selected;
      for (const layer of layers) {
        layer.setStyle({
          color: selected ? "#97701f" : "#ffffff",
          weight: selected ? 1.8 : 0.8,
          opacity: selected || !selectedCity ? 0.95 : 0.45,
          fillColor: selected ? "#d7b653" : cityColors[city] ?? "#d8e2eb",
          fillOpacity: selected ? 0.75 : dimmed ? 0.10 : 0.48,
        });
      }
    }
  }, [citySummary, selectedCity]);

  function showAllRegions() {
    setSelectedArea("");
    onSelectCity("");
    if (mapRef.current && boundsRef.current) {
      mapRef.current.fitBounds(boundsRef.current, { padding: [28, 28], maxZoom: 11 });
    }
  }

  return (
    <div className="jakarta-map-module">
      <div className="jakarta-map-status">
        <span><i />{selectedCity && selectedArea ? "Area dipilih: " + selectedArea : status}</span>
        <button type="button" onClick={showAllRegions} disabled={!selectedCity}>Tampilkan semua DKI</button>
      </div>
      <div className="jakarta-map-canvas jakarta-leaflet-canvas" ref={mapElement} aria-label="Peta interaktif batas kelurahan DKI Jakarta" />
      {mapError && <p className="jakarta-map-error" role="status">{mapError} Pilihan kota administrasi tetap tersedia pada daftar di samping.</p>}
      <div className="jakarta-map-legend">
        {Object.entries(cityColors).map(([city, color]) => (
          <span key={city}><i style={{ backgroundColor: color }} />{city}</span>
        ))}
      </div>
    </div>
  );
}
