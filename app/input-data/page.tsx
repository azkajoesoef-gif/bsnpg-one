import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { InputDataCenter } from "./input-data-center";
import { getVerifiedClaims } from "@/lib/auth";

export const instant = false;

export default async function InputDataPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  return (
    <UnifiedModuleFrame email={email} activeModule="input-data" demoMode={claims.demo === true}>
      <InputDataCenter demoMode={claims.demo === true} />
    </UnifiedModuleFrame>
  );
}
