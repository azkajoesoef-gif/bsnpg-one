import { BSNPGLogo } from "@/components/bsnpg-logo";
import Link from "next/link";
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
    <main className="command-login min-h-screen bg-[#071426] text-[#F2F6FC] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(440px,560px)]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#0D1B33] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-14">
        <div className="pointer-events-none absolute -right-44 top-1/4 h-[620px] w-[620px] rounded-full border border-white/[.07]" />
        <div className="pointer-events-none absolute -right-24 top-[32%] h-[460px] w-[460px] rounded-full border border-[#D7B653]/[.18]" />
        <div className="pointer-events-none absolute -right-3 top-[39%] h-[300px] w-[300px] rounded-full border border-white/[.06]" />
        <div className="relative flex items-center gap-4">
          <BSNPGLogo size={58} priority />
          <div>
            <p className="text-lg font-extrabold tracking-[.09em]">BSNPG <span className="text-[#D7B653]">ONE</span></p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Badan Saksi Nasional · DKI Jakarta</p>
          </div>
        </div>

        <div className="relative max-w-2xl pb-14">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D7B653]/30 bg-[#D7B653]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#E8CA78]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D7B653]" />
            Integrated Operations Platform
          </p>
          <h1 className="mt-6 max-w-xl text-4xl font-bold leading-[1.12] tracking-[-.035em] xl:text-5xl">
            Satu platform untuk koordinasi dan kesiapan operasional.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-slate-300">
            Kelola personel, organisasi, pengembangan kapasitas, kegiatan, laporan, dan dukungan operasional dalam satu ruang kerja terpadu.
          </p>
          <div className="mt-9 flex flex-wrap gap-2">
            {["Manajemen organisasi","Operasi saksi","Analisis data"].map((label) => (
              <span key={label} className="rounded-lg border border-white/10 bg-white/[.05] px-3 py-2 text-xs text-slate-300">{label}</span>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-[10px] text-slate-400">
          <span>BSNPG ONE · DKI Jakarta</span>
          <span>Platform internal organisasi</span>
        </div>
      </section>

      <section className="flex min-h-screen flex-col justify-center px-5 py-8 sm:px-8 lg:px-10 xl:px-14">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BSNPGLogo size={46} priority />
            <div>
              <p className="font-extrabold tracking-[.08em] text-[#EEF3FA]">BSNPG <span className="text-[#B8912B]">ONE</span></p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.14em] text-[#8298B1]">DKI Jakarta</p>
            </div>
          </div>
          <div className="login-card rounded-[20px] border border-[#2C4564] bg-[#10243D] p-6 shadow-2xl sm:p-9">
            <div className="mb-7 hidden items-center gap-3 lg:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF7E9] text-lg text-[#8A6B1D]">◈</div>
              <span className="text-[10px] font-bold uppercase tracking-[.18em] text-[#8A6B1D]">Secure workspace access</span>
            </div>
            <h2 className="login-title text-[26px] font-bold tracking-[-.025em] text-[#F2F6FC]">Selamat datang kembali</h2>
            <p className="login-copy mt-2 text-sm leading-6 text-[#AFC0D4]">
              Masuk menggunakan akun organisasi yang telah diberikan administrator.
            </p>
            <div className="mt-7">
              <LoginForm demoEnabled={isDemoLoginEnabled()} />
            </div>
            <p className="mt-5 text-center text-xs text-[#8298B1]">
              Bertugas sebagai saksi TPS? <Link href="/saksi/login" className="font-bold text-[#E8CA78] hover:underline">Masuk ke Aplikasi Saksi</Link>
            </p>
          </div>
          <p className="mt-6 text-center text-[11px] leading-5 text-[#8995A6]">
            Akses terbatas untuk akun yang telah terdaftar. Penggunaan data mengikuti hak akses akun.
          </p>
        </div>
      </section>
    </main>
  );
}
