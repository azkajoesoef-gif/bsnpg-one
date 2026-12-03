import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { WitnessWorkspace } from "../witness-workspace";

export const instant = false;

export default async function WitnessPortalPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  return (
    <UnifiedModuleFrame email={email} activeModule="portal-saksi" demoMode={claims.demo === true}>
      <WitnessWorkspace initialMode="saksi" />
    </UnifiedModuleFrame>
  );
}