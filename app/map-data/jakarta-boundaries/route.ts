import { NextResponse } from "next/server";

const DKI_JAKARTA_BOUNDARY_URL =
  "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85/query" +
  "?where=1%3D1&outFields=wadmkd%2Cwadmkc%2Cwadmkk&returnGeometry=true&outSR=4326&f=geojson";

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

export async function GET() {
  try {
    const upstream = await fetch(DKI_JAKARTA_BOUNDARY_URL, {
      headers: { Accept: "application/geo+json, application/json" },
      cache: "force-cache",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Portal GIS Pemerintah Provinsi DKI Jakarta tidak dapat diakses.", upstreamStatus: upstream.status },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const collection = await upstream.json() as FeatureCollection;
    if (collection.error || !Array.isArray(collection.features) || collection.features.length === 0) {
      return NextResponse.json(
        { error: collection.error?.message ?? "Data batas kelurahan DKI Jakarta tidak tersedia." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const municipalities = [...new Set(
      collection.features
        .map((feature) => normalizeMunicipality(String(
          feature.properties?.wadmkk ?? feature.properties?.WADMKK ?? "",
        )))
        .filter(Boolean),
    )];

    return NextResponse.json(
      {
        ...collection,
        source: "Portal GIS Pemerintah Provinsi DKI Jakarta · Batas Administrasi Kelurahan DKI Jakarta",
        loadedMunicipalities: municipalities,
      },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Tidak berhasil mengambil batas administrasi dari portal GIS Pemerintah Provinsi DKI Jakarta." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
