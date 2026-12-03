import { redirect } from "next/navigation";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { PersonnelManager } from "./personnel-manager";

export const instant = false;

export default async function PersonelPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <UnifiedModuleFrame email={typeof claims.email === "string" ? claims.email : ""} activeModule="personel">
      <PersonnelManager email={typeof claims.email === "string" ? claims.email : ""} />
    </UnifiedModuleFrame>
  );
}