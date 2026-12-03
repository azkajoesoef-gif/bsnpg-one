import { NextResponse } from "next/server";

const DKI_JAKARTA_BOUNDARY_URL =
  "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85/query" +
  "?where=1%3D1&outFields=wadmkd%2Cwadmkc%2Cwadmkk&returnGeometry=true&outSR=4326&f=geojson";
const BNPB_SERIBU_BOUNDARY_URL =
  "https://gis.bnpb.go.id/server/rest/services/Basemap/batas_administrasi/MapServer/2/query" +
  "?where=NAMA_KAB%20LIKE%20%27%25Seribu%25%27&outFields=NAMA_PROP%2CNAMA_KAB&returnGeometry=true&outSR=4326&f=geojson";

export async function GET() {
  try {
    const upstream = await fetch(DKI_JAKARTA_BOUNDARY_URL, {
      headers: { Accept: "application/geo+json, application/json" },
      cache: "force-cache",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Portal GIS Pemprov DKI Jakarta tidak dapat diakses.", upstreamStatus: upstream.status },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const collection = await upstream.json() as {
      type?: string;
      features?: Array<{ type?: string; geometry?: unknown; properties?: Record<string, unknown> }>;
      error?: { message?: string };
    };

    if (collection.error || !Array.isArray(collection.features) || collection.features.length === 0) {
      return NextResponse.json(
        { error: collection.error?.message ?? "Data batas kelurahan tidak tersedia." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    // The DKI kelurahan service omits Kepulauan Seribu. Add only that
    // administrative polygon from BNPB's national kabupaten boundary layer.
    try {
      const seribuResponse = await fetch(BNPB_SERIBU_BOUNDARY_URL, {
        headers: { Accept: "application/geo+json, application/json" },
        cache: "force-cache",
      });
      if (seribuResponse.ok) {
        const seribuCollection = await seribuResponse.json() as {
          features?: Array<{ type?: string; geometry?: unknown; properties?: Record<string, unknown> }>;
        };
        const seribuFeatures = (seribuCollection.features ?? [])
          .filter((feature) => String(feature.properties?.NAMA_KAB ?? "").toLocaleLowerCase("id-ID").includes("seribu"))
          .map((feature) => ({
            ...feature,
            properties: {
              ...feature.properties,
              WADMKK: String(feature.properties?.NAMA_KAB ?? "Kepulauan Seribu"),
            },
          }));
        collection.features = [...collection.features, ...seribuFeatures];
      }
    } catch {
      // Keep the five DKI city boundary layers usable if the optional island boundary is unavailable.
    }

    return NextResponse.json(collection, {
      headers: { "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return NextResponse.json(
      { error: "Tidak berhasil mengambil batas wilayah dari portal GIS Pemprov DKI Jakarta." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
