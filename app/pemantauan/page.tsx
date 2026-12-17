import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { WitnessWorkspace } from "../witness-workspace";

export const instant = false;

/** Legacy monitoring route retained as an alias for Command Center. */
export default async function MonitoringPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  return (
    <UnifiedModuleFrame email={email} activeModule="witness-management" demoMode={claims.demo === true}>
      <WitnessWorkspace initialMode="pengelola" />
    </UnifiedModuleFrame>
  );
}