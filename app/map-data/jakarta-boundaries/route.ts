import { NextResponse } from "next/server";

type GeoFeature = {
  type?: string;
  geometry?: unknown;
  properties?: Record<string, unknown>;
};

type FeatureCollection = {
  type?: string;
  features?: GeoFeature[];
  error?: { message?: string };
};

type BoundarySource = {
  name: string;
  url: string;
};

const query = "?where=1%3D1&outFields=wadmkd%2Cwadmkc%2Cwadmkk&returnGeometry=true&outSR=4326&f=geojson";

// All sources below are published by the DKI Jakarta Government GIS portal.
// The first is the current detailed kelurahan layer. The others are alternate
// published exports of the same administrative geography, used only when the
// primary ArcGIS layer is temporarily unavailable.
const BOUNDARY_SOURCES: BoundarySource[] = [
  {
    name: "Portal GIS DKI · Batas Administrasi Kelurahan DKI Jakarta (layer 85)",
    url: "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85/query" + query,
  },
  {
    name: "Portal GIS DKI · batas_administrasi_kelurahan_dki (layer 0)",
    url: "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/batas_administrasi_kelurahan_dki/FeatureServer/0/query" + query,
  },
  {
    name: "Portal GIS DKI · Batas_Admin_Kelurahan_max (layer 0)",
    url: "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Admin_Kelurahan_max/FeatureServer/0/query" + query,
  },
];

const MUNICIPALITIES = [
  "Jakarta Pusat",
  "Jakarta Utara",
  "Jakarta Barat",
  "Jakarta Selatan",
  "Jakarta Timur",
  "Kepulauan Seribu",
];

function normalizeMunicipality(value: string) {
  const normalized = value.toLocaleLowerCase("id-ID").replace(/[^a-z]/g, "");
  if (normalized.includes("kepulauanseribu") || normalized.includes("kepseribu")) {
    return "Kepulauan Seribu";
  }
  for (const city of ["Pusat", "Utara", "Barat", "Selatan", "Timur"]) {
    if (normalized.includes("jakarta" + city.toLocaleLowerCase("id-ID"))) {
      return "Jakarta " + city;
    }
  }
  return "";
}

function normalizeCollection(collection: FeatureCollection) {
  const features = (collection.features ?? []).filter((feature) => Boolean(
    feature.geometry && normalizeMunicipality(String(
      feature.properties?.wadmkk ?? feature.properties?.WADMKK ?? "",
    )),
  ));
  const loadedMunicipalities = [...new Set(
    features.map((feature) => normalizeMunicipality(String(
      feature.properties?.wadmkk ?? feature.properties?.WADMKK ?? "",
    ))).filter(Boolean),
  )];

  return { features, loadedMunicipalities };
}

async function fetchSource(source: BoundarySource) {
  const response = await fetch(source.url, {
    headers: { Accept: "application/geo+json, application/json" },
    cache: "force-cache",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }

  const collection = await response.json() as FeatureCollection;
  if (collection.error) throw new Error(collection.error.message ?? "ArcGIS returned an error.");

  const normalized = normalizeCollection(collection);
  const missing = MUNICIPALITIES.filter((city) => !normalized.loadedMunicipalities.includes(city));
  if (!normalized.features.length || missing.length > 0) {
    throw new Error(
      "Batas wilayah belum lengkap. Wilayah tidak ditemukan: " + (missing.join(", ") || "semua wilayah"),
    );
  }

  return {
    collection: { ...collection, features: normalized.features },
    loadedMunicipalities: normalized.loadedMunicipalities,
  };
}

export async function GET() {
  const failures: string[] = [];

  for (const source of BOUNDARY_SOURCES) {
    try {
      const result = await fetchSource(source);
      return NextResponse.json(
        {
          ...result.collection,
          source: source.name,
          loadedMunicipalities: result.loadedMunicipalities,
        },
        {
          headers: {
            "Cache-Control": "private, max-age=3600, stale-while-revalidate=86400",
          },
        },
      );
    } catch (error) {
      failures.push(source.name + ": " + (error instanceof Error ? error.message : "permintaan gagal"));
    }
  }

  return NextResponse.json(
    {
      error: "Seluruh sumber batas wilayah resmi DKI sedang tidak dapat diakses.",
      details: failures,
    },
    { status: 502, headers: { "Cache-Control": "no-store" } },
  );
}
