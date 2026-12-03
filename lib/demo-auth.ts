import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const DEMO_SESSION_COOKIE = "bsnpg-demo-session";
const DEMO_SESSION_SECONDS = 60 * 60 * 8;

export type DemoSessionClaims = {
  sub: "bsnpg-demo-admin";
  email: "admin@bsnpg.demo";
  role: "demo";
  demo: true;
  exp: number;
};

export function isDemoLoginEnabled() {
  return process.env.BSNPG_DEMO_LOGIN_ENABLED === "true" && Boolean(process.env.BSNPG_DEMO_LOGIN_SECRET);
}

export function createDemoSessionToken() {
  if (!isDemoLoginEnabled()) throw new Error("Akun uji belum diaktifkan.");
  const claims: DemoSessionClaims = {
    sub: "bsnpg-demo-admin", email: "admin@bsnpg.demo", role: "demo", demo: true,
    exp: Math.floor(Date.now() / 1000) + DEMO_SESSION_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = createHmac("sha256", process.env.BSNPG_DEMO_LOGIN_SECRET!).update(payload).digest("base64url");
  return payload + "." + signature;
}

export function verifyDemoSession(token?: string): DemoSessionClaims | null {
  if (!token || !isDemoLoginEnabled()) return null;
  const [payload, suppliedSignature, extra] = token.split(".");
  if (!payload || !suppliedSignature || extra) return null;
  const expected = createHmac("sha256", process.env.BSNPG_DEMO_LOGIN_SECRET!).update(payload).digest();
  let actual: Buffer;
  try { actual = Buffer.from(suppliedSignature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as DemoSessionClaims;
    if (claims.sub !== "bsnpg-demo-admin" || claims.demo !== true || claims.role !== "demo" ||
        !Number.isFinite(claims.exp) || claims.exp <= Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch { return null; }
}
