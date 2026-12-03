import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth";
import { WitnessWorkspace } from "../witness-workspace";

export const instant = false;

export default async function MonitoringPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <WitnessWorkspace
      email={typeof claims.email === "string" ? claims.email : ""}
      initialMode="pengelola"
    />
  );
}
