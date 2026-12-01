import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth";
import { PersonnelManager } from "./personnel-manager";

export const instant = false;

export default async function PersonelPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <PersonnelManager
      email={typeof claims.email === "string" ? claims.email : ""}
    />
  );
}