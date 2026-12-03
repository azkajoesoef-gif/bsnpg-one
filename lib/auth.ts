import "server-only";
import { cookies } from "next/headers";
import { createClient } from "./supabase/server";
import { DEMO_SESSION_COOKIE, verifyDemoSession } from "./demo-auth";

export async function getVerifiedClaims() {
  const store = await cookies();
  const demo = verifyDemoSession(store.get(DEMO_SESSION_COOKIE)?.value);
  if (demo) return demo;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;
  return data?.claims ?? null;
}
