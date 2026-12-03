import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UnifiedModuleFrame, type UnifiedModule } from "./unified-module-frame";
import { getVerifiedClaims } from "@/lib/auth";
import { DemoWorkspace, type DemoModule } from "./demo-workspace";
import { AIAssistant } from "./ai-assistant/ai-assistant";
import { OperationalWorkspace } from "./operational-workspace";

export async function PrototypePage({ module }: { module: DemoModule }) {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const demoMode = claims.demo === true;

  return (
    <UnifiedModuleFrame email={email} activeModule={module as UnifiedModule} demoMode={demoMode}>
      {module === "ai-assistant" ? (
        <AIAssistant />
      ) : demoMode ? (
        <DemoWorkspace module={module} email={email} />
      ) : (
        <OperationalWorkspace module={module} />
      )}
    </UnifiedModuleFrame>
  );
}
