import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { WitnessWorkspace } from "@/app/witness-workspace";
import { DemoUnavailable } from "@/app/demo-unavailable";

export const instant = false;

export default async function WitnessManagementPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="witness-management" demoMode={demoMode}>
      {demoMode ? (
        <WitnessWorkspace initialMode="pengelola" />
      ) : (
        <DemoUnavailable
          title="Pengelolaan Saksi"
          description="Ruang kerja pengelola saksi akan menampung pendaftaran, verifikasi, penempatan, mandat, kesiapan, serta pemantauan laporan. Data demo tidak ditampilkan pada akun terintegrasi."
        />
      )}
    </UnifiedModuleFrame>
  );
}
