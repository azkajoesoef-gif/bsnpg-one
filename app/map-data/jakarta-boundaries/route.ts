import { NextResponse } from "next/server";

const DKI_JAKARTA_BOUNDARY_URL =
  "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85/query" +
  "?where=1%3D1&outFields=wadmkd%2Cwadmkc%2Cwadmkk&returnGeometry=true&outSR=4326&f=geojson";
const GEOBOUNDARIES_SERIBU_URL =
  "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson";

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

function adminName(feature: GeoFeature) {
  return String(
    feature.properties?.wadmkk ??
    feature.properties?.WADMKK ??
    feature.properties?.shapeName ??
    "",
  );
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

    // The DKI layer supplies detailed mainland kelurahan polygons but omits
    // Kabupaten Administrasi Kepulauan Seribu. Add that ADM2 polygon from
    // geoBoundaries (BPS / WFP / OCHA source metadata).
    let islandSource = "geoBoundaries IDN ADM2";
    try {
      const islandResponse = await fetch(GEOBOUNDARIES_SERIBU_URL, {
        headers: { Accept: "application/geo+json, application/json" },
        cache: "force-cache",
      });
      if (islandResponse.ok) {
        const islandCollection = await islandResponse.json() as FeatureCollection;
        const islandFeatures = (islandCollection.features ?? [])
          .filter((feature) => adminName(feature).toLocaleLowerCase("id-ID").includes("kepulauan seribu"))
          .map((feature) => ({
            ...feature,
            properties: {
              ...feature.properties,
              WADMKK: adminName(feature),
              WADMKC: "",
              WADMKD: "",
            },
          }));
        if (islandFeatures.length > 0) {
          collection.features = [...collection.features, ...islandFeatures];
        } else {
          islandSource = "geoBoundaries Kepulauan Seribu tidak ditemukan";
        }
      } else {
        islandSource = "geoBoundaries tidak tersedia (HTTP " + islandResponse.status + ")";
      }
    } catch {
      islandSource = "geoBoundaries tidak dapat diakses";
    }

    const municipalities = [...new Set(
      (collection.features ?? [])
        .map((feature) => adminName(feature))
        .filter(Boolean),
    )];

    return NextResponse.json(
      {
        ...collection,
        source: {
          mainland: "Portal GIS Pemerintah Provinsi DKI Jakarta · Batas Administrasi Kelurahan",
          kepulauanSeribu: islandSource,
        },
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
