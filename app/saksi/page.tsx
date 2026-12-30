import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BSNPGLogo } from "@/components/bsnpg-logo";
import { signOutSaksi } from "@/app/actions/auth";
import { getVerifiedClaims } from "@/lib/auth";
import { SaksiMobileWorkspace } from "./saksi-mobile-workspace";

export const instant = false;

export default async function SaksiPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/saksi/login");
  const email = typeof claims.email === "string" ? claims.email : "";

  return (
    <main className="min-h-screen bg-[#071426] text-[#F2F6FC]">
      <header className="sticky top-0 z-20 border-b border-[#29415F] bg-[#09182A]/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[520px] items-center justify-between gap-3">
          <Link href="/saksi" className="flex items-center gap-3">
            <BSNPGLogo size={38} priority />
            <span className="leading-tight">
              <strong className="block text-sm tracking-[.06em]">BSNPG <span className="text-[#D7B653]">ONE</span></strong>
              <small className="text-[9px] font-bold uppercase tracking-[.15em] text-[#8298B1]">Aplikasi Saksi</small>
            </span>
          </Link>
          <form action={signOutSaksi}>
            <button type="submit" className="rounded-xl border border-[#304966] px-3 py-2 text-xs font-semibold text-[#B8C7D8]">Keluar</button>
          </form>
        </div>
      </header>
      <SaksiMobileWorkspace email={email} />
    </main>
  );
}
