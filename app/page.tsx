import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { WitnessWorkspace } from "./witness-workspace";

export const instant = false;

export default async function HomePage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <WitnessWorkspace
      email={typeof claims.email === "string" ? claims.email : ""}
      initialMode="pengelola"
    />
  );
}
