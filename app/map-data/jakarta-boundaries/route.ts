import { NextResponse } from "next/server";

const JAKARTA_BOUNDARY_URL =
  "https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_DESAKEL_AR/MapServer/0/query" +
  "?where=WADMPR%20LIKE%20%27%25JAKARTA%25%27" +
  "&outFields=WADMKD%2CWADMKC%2CWADMKK%2CWADMPR" +
  "&returnGeometry=true&outSR=4326&f=geojson";

export async function GET() {
  try {
    const upstream = await fetch(JAKARTA_BOUNDARY_URL, {
      headers: { Accept: "application/geo+json, application/json" },
      cache: "force-cache",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Layanan geospasial BIG tidak dapat diakses.", upstreamStatus: upstream.status },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const collection = await upstream.json() as {
      type?: string;
      features?: Array<{ type?: string; geometry?: unknown; properties?: Record<string, unknown> }>;
      exceededTransferLimit?: boolean;
      error?: { message?: string };
    };

    if (collection.error || !Array.isArray(collection.features) || collection.features.length === 0) {
      return NextResponse.json(
        { error: collection.error?.message ?? "Data batas administrasi Jakarta tidak tersedia." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const jakartaCities = new Set(
      collection.features
        .map((feature) => String(feature.properties?.WADMKK ?? feature.properties?.wadmkk ?? "").toLocaleLowerCase("id-ID"))
        .filter(Boolean),
    );

    return NextResponse.json(
      {
        ...collection,
        source: "Badan Informasi Geospasial · RBI BATAS_DESAKEL_AR",
        loadedMunicipalities: [...jakartaCities],
      },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Tidak berhasil mengambil batas administrasi dari layanan geospasial BIG." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
