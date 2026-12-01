import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth";
import { DashboardClient } from "./dashboard-client";

export const instant = false;

export default async function HomePage() {
  const claims = await getVerifiedClaims();

  if (!claims?.sub) redirect("/login");

  return (
    <DashboardClient
      email={typeof claims.email === "string" ? claims.email : ""}
    />
  );
}