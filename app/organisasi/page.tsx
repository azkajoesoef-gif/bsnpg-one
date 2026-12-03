import { redirect } from "next/navigation";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { OrganizationManager } from "./organization-manager";

export const instant = false;

export default async function OrganizationPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <UnifiedModuleFrame email={typeof claims.email === "string" ? claims.email : ""} activeModule="organisasi">
      <OrganizationManager email={typeof claims.email === "string" ? claims.email : ""} />
    </UnifiedModuleFrame>
  );
}