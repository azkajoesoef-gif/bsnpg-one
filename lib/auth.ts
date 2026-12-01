import "server-only";

import { createClient } from "./supabase/server";

export async function getVerifiedClaims() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) return null;
  return data?.claims ?? null;
}