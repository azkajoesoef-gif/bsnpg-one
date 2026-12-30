import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BSNPGLogo } from "@/components/bsnpg-logo";
import { getVerifiedClaims } from "@/lib/auth";
import { SaksiLoginForm } from "./saksi-login-form";

export const instant = false;

export default async function SaksiLoginPage() {
  await connection();
  const claims = await getVerifiedClaims();
  if (claims?.sub) redirect("/saksi");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071426] px-4 py-10 text-[#F2F6FC]">
      <div className="w-full max-w-[430px]">
        <div className="mb-7 flex items-center justify-center gap-3">
          <BSNPGLogo size={52} priority />
          <div><p className="text-lg font-extrabold tracking-[.08em]">BSNPG <span className="text-[#D7B653]">ONE</span></p><p className="mt-1 text-[10px] font-bold uppercase tracking-[.16em] text-[#8298B1]">Aplikasi Saksi</p></div>
        </div>
        <section className="rounded-3xl border border-[#2B4565] bg-[#10243D] p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-extrabold">Masuk sebagai Saksi</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Gunakan akun yang diberikan oleh koordinator atau operator BSNPG.</p>
          <div className="mt-6"><SaksiLoginForm /></div>
          <p className="mt-5 text-center text-[11px] leading-5 text-[#8298B1]">Belum menerima akun? Hubungi koordinator atau operator yang menugaskan Anda.</p>
        </section>
        <p className="mt-6 text-center text-xs text-[#8298B1]">Petugas operator atau administrator? <Link href="/login" className="font-bold text-[#E8CA78] hover:underline">Masuk ke Portal BSNPG ONE</Link></p>
      </div>
    </main>
  );
}
