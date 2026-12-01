import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth";
import { AcademyManager } from "./academy-manager";

export const instant = false;

export default async function AcademyPage() {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");

  return (
    <AcademyManager
      email={typeof claims.email === "string" ? claims.email : ""}
    />
  );
}