import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { PersonnelManager } from "./personnel-manager";
import { DemoAdminPreview } from "@/app/demo-admin-preview";

export const instant = false;

export default async function PersonelPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="personel" demoMode={demoMode}>
      {demoMode ? <DemoAdminPreview module="personel" /> : <PersonnelManager />}
    </UnifiedModuleFrame>
  );
}