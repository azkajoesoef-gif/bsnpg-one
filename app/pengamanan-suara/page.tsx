import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { UnifiedModuleFrame } from "@/app/unified-module-frame";
import { DemoUnavailable } from "@/app/demo-unavailable";
import { ElectionWorkspace } from "./election-workspace";

export const instant = false;

export default async function ElectionSecurityPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;
  return (
    <UnifiedModuleFrame email={email} activeModule="pengamanan-suara" demoMode={demoMode}>
      {demoMode ? (
        <ElectionWorkspace />
      ) : (
        <DemoUnavailable
          title="Pengamanan Suara"
          description="Workspace periode pemilihan, master TPS, penugasan, pencatatan hasil, dan pemeriksaan sumber akan diaktifkan setelah model data dan hak akses terintegrasi disetujui. Data contoh tidak ditampilkan pada akun terintegrasi."
        />
      )}
    </UnifiedModuleFrame>
  );
}
