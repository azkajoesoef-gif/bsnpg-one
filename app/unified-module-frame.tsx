"use client";

import { BSNPGLogo } from "@/components/bsnpg-logo";

import Link from "next/link";
import type { ReactNode } from "react";

export type UnifiedModule = "personel" | "organisasi" | "academy" | "kegiatan" | "laporan" | "dokumen" | "ai-assistant";

const items: { id: UnifiedModule | "command-center" | "portal-saksi"; label: string; href: string; icon: string }[] = [
  { id: "command-center", label: "Command Center", href: "/", icon: "◈" },
  { id: "portal-saksi", label: "Portal Saksi Lapangan", href: "/portal-saksi", icon: "⌖" },
  { id: "personel", label: "Personel", href: "/personel", icon: "♙" },
  { id: "organisasi", label: "Organisasi", href: "/organisasi", icon: "♧" },
  { id: "academy", label: "BSNPG Academy", href: "/academy", icon: "▣" },
  { id: "kegiatan", label: "Kegiatan", href: "/kegiatan", icon: "◷" },
  { id: "laporan", label: "Laporan", href: "/laporan", icon: "▤" },
  { id: "dokumen", label: "Dokumen", href: "/dokumen", icon: "▱" },
  { id: "ai-assistant", label: "AI Assistant", href: "/ai-assistant", icon: "✦" },
];

export function UnifiedModuleFrame({ email, activeModule, children, demoMode = false }: { email: string; activeModule: UnifiedModule; children: ReactNode; demoMode?: boolean }) {
  const isAssistant = activeModule === "ai-assistant";
  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 md:px-7">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <BSNPGLogo size={44} priority />
            <span className="min-w-0"><span className="block truncate text-sm font-extrabold tracking-[.08em] text-[#10213d]">BSNPG <span className="text-[#ba8d17]">ONE</span></span><span className="block text-[10px] font-medium tracking-wide text-slate-400">WITNESS OPERATIONS PLATFORM</span></span>
          </Link>
          <div className="hidden items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[9px] font-extrabold tracking-[.16em] text-amber-800 sm:flex"><span className={"h-1.5 w-1.5 rounded-full " + (isAssistant ? "bg-indigo-500" : "bg-emerald-500")} />{demoMode ? "MODE UJI" : isAssistant ? "AI ASSISTANT" : "MODE TERINTEGRASI"}</div>
          <div className="flex min-w-0 items-center gap-2"><span className="hidden max-w-[180px] truncate text-xs text-slate-500 lg:block">{email || "Akun BSNPG"}</span><Link href="/" className="shrink-0 rounded-lg bg-[#10213d] px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#1b355d] sm:text-xs">← Command Center</Link></div>
        </div>
      </header>
      <div className="mx-auto max-w-[1600px] px-4 pb-5 pt-4 md:px-7 md:pb-7 md:pt-5">
        <nav aria-label="Navigasi utama" className="mb-4 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {items.map(item => { const active=item.id===activeModule; return <Link key={item.id} href={item.href} aria-current={active?"page":undefined} className={"flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition "+(active?"bg-[#10213d] text-white shadow-sm":"border border-slate-200 bg-white text-slate-600")}><span>{item.icon}</span>{item.label}</Link>; })}
        </nav>
        <div className="grid gap-5 md:grid-cols-[236px_minmax(0,1fr)] md:gap-5">
          <aside className="hidden md:block"><div className="sticky top-[88px] space-y-5">
            <section className="rounded-2xl bg-[#10213d] p-4 text-white shadow-xl shadow-slate-900/10"><div className="text-[9px] font-bold uppercase tracking-[.2em] text-[#e7c35e]">Pusat Komando</div><div className="mt-2 text-lg font-bold leading-tight">Operasi Saksi<br/>DKI Jakarta</div><div className="mt-3 flex items-center gap-2 text-[10px] text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Platform terintegrasi</div></section>
            <nav aria-label="Menu modul" className="space-y-1">{items.map((item,index)=>{const active=item.id===activeModule;const separated=index===2||index===8;return <div key={item.id}>{separated&&<div className="my-3 border-t border-slate-200"/>}<Link href={item.href} aria-current={active?"page":undefined} className={"flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition "+(active?"bg-[#10213d] text-white shadow-md":"text-slate-500 hover:bg-white hover:text-slate-800")}><span className="w-5 shrink-0 text-center">{item.icon}</span><span>{item.label}</span></Link></div>;})}</nav>
            <section className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Keterangan data</div><p className="mt-2 text-xs leading-5 text-slate-500">Modul dikelola dalam satu portal BSNPG ONE. Data dan tindakan mengikuti sumber data serta hak akses akun yang sedang aktif.</p></section>
          </div></aside>
          <section className="unified-module-content min-w-0 space-y-5">{demoMode && <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"><span><strong>AKUN UJI ·</strong> Data contoh dan simulasi lokal. Database produksi tidak diakses.</span><span className="rounded-full bg-white/80 px-2.5 py-1 font-bold">READ ONLY</span></div>}{children}</section>
        </div>
      </div>
    </div>
  );
}
