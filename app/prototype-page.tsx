import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth";
import { DemoWorkspace, type DemoModule } from "./demo-workspace";
import { OperationalWorkspace } from "./operational-workspace";

export async function PrototypePage({ module }: { module: DemoModule }) {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  if (module !== "ai-assistant") {
    return <OperationalWorkspace module={module} />;
  }

  return <DemoWorkspace module={module} email={typeof claims.email === "string" ? claims.email : ""} />;
}
