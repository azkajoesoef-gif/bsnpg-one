import { redirect } from "next/navigation";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { AcademyManager } from "./academy-manager";
import { DemoAdminPreview } from "@/app/demo-admin-preview";

export const instant = false;

export default async function AcademyPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="academy" demoMode={demoMode}>
      {demoMode ? <DemoAdminPreview module="academy" /> : <AcademyManager email={email} />}
    </UnifiedModuleFrame>
  );
}