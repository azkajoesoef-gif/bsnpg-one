import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { WitnessWorkspace } from "../witness-workspace";
import { DemoUnavailable } from "@/app/demo-unavailable";

export const instant = false;

export default async function WitnessPortalPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="portal-saksi" demoMode={claims.demo === true}>
      {demoMode ? (
        <WitnessWorkspace initialMode="saksi" />
      ) : (
        <DemoUnavailable
          title="Portal Saksi Lapangan"
          description="Workspace saksi menyediakan informasi penugasan, mandat, checklist kesiapan, check-in, dan pelaporan. Data contoh hanya tersedia pada akun uji; akun terintegrasi menunggu integrasi data dan hak akses yang sesuai."
        />
      )}
    </UnifiedModuleFrame>
  );
}