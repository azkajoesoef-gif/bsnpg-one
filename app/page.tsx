import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { CommandCenterWorkspace } from "./command-center-workspace";

export const instant = false;

export default async function HomePage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  return (
    <UnifiedModuleFrame email={email} activeModule="command-center" demoMode={claims.demo === true}>
      <CommandCenterWorkspace demoMode={claims.demo === true} />
    </UnifiedModuleFrame>
  );
}
