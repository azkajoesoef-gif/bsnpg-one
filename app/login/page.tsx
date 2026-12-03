import { BSNPGLogo } from "@/components/bsnpg-logo";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getVerifiedClaims } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { isDemoLoginEnabled } from "@/lib/demo-auth";

export const instant = false;

export default async function LoginPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (claims?.sub) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa] px-5 py-10 text-slate-800">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <BSNPGLogo size={52} priority />
          <div>
            <p className="font-bold tracking-wide text-[#101c35]">BSNPG ONE</p>
            <p className="text-xs text-slate-500">Management System</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-[#101c35]">Sign in</h1>
        <p className="mb-7 mt-2 text-sm text-slate-500">
          Use your provisioned organizational account.
        </p>

        <LoginForm demoEnabled={isDemoLoginEnabled()} />
      </section>
    </main>
  );
}