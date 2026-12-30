import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_SESSION_COOKIE, isDemoLoginEnabled, verifyDemoSession } from "@/lib/demo-auth";

function redirectWithCookies(
  request: NextRequest,
  source: NextResponse,
  pathname: string
) {
  const destination = NextResponse.redirect(new URL(pathname, request.url));

  source.cookies.getAll().forEach((cookie) => {
    destination.cookies.set(cookie);
  });

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) destination.headers.set(header, value);
  }

  return destination;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isStaffLoginPage = pathname === "/login";
  const isSaksiLoginPage = pathname === "/saksi/login";
  const isPublicLoginPage = isStaffLoginPage || isSaksiLoginPage;
  const isSaksiRoute = pathname === "/saksi" || pathname.startsWith("/saksi/");
  const loginPath = isSaksiRoute ? "/saksi/login" : "/login";

  if (verifyDemoSession(request.cookies.get(DEMO_SESSION_COOKIE)?.value)) {
    if (isStaffLoginPage) return NextResponse.redirect(new URL("/", request.url));
    if (isSaksiLoginPage) return NextResponse.redirect(new URL("/saksi", request.url));
    return NextResponse.next({ request });
  }

  // On an isolated preview service, never attempt a Supabase session lookup.
  // Only a signed demo cookie may enter protected application pages.
  if (isDemoLoginEnabled()) {
    if (isPublicLoginPage) return NextResponse.next({ request });
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL(loginPath, request.url));
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  let claims = null;
  try {
    const result = await supabase.auth.getClaims();
    if (!result.error) claims = result.data?.claims ?? null;
  } catch {
    claims = null;
  }

  if (!claims?.sub && !isPublicLoginPage) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return redirectWithCookies(request, response, loginPath);
  }

  if (claims?.sub && isStaffLoginPage) {
    return redirectWithCookies(request, response, "/");
  }

  if (claims?.sub && isSaksiLoginPage) {
    return redirectWithCookies(request, response, "/saksi");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
