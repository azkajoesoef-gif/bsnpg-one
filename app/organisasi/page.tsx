import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { OrganizationManager } from "./organization-manager";
import { DemoAdminPreview } from "@/app/demo-admin-preview";

export const instant = false;

export default async function OrganizationPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="organisasi" demoMode={demoMode}>
      {demoMode ? <DemoAdminPreview module="organisasi" /> : <OrganizationManager />}
    </UnifiedModuleFrame>
  );
}