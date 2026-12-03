import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 21_600;

const DKI_JAKARTA_BOUNDARY_URL =
  "https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85/query" +
  "?where=1%3D1&outFields=wadmkd%2Cwadmkc%2Cwadmkk&returnGeometry=true&outSR=4326&f=geojson";

export async function GET() {
  try {
    const upstream = await fetch(DKI_JAKARTA_BOUNDARY_URL, {
      headers: { Accept: "application/geo+json, application/json" },
      next: { revalidate: 21_600 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Portal GIS Pemprov DKI Jakarta tidak dapat diakses.", upstreamStatus: upstream.status },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const collection = await upstream.json() as {
      type?: string;
      features?: unknown[];
      error?: { message?: string };
    };

    if (collection.error || !Array.isArray(collection.features) || collection.features.length === 0) {
      return NextResponse.json(
        { error: collection.error?.message ?? "Data batas kelurahan tidak tersedia." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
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
