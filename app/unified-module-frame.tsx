"use client";

import { useState } from "react";
import { BSNPGLogo } from "@/components/bsnpg-logo";
import { signOut } from "@/app/actions/auth";
import Link from "next/link";
import type { ReactNode } from "react";

export type UnifiedModule = "command-center" | "portal-saksi" | "personel" | "organisasi" | "academy" | "kegiatan" | "laporan" | "dokumen" | "ai-assistant";

type NavigationItem = { id: UnifiedModule; label: string; href: string; icon: string };

const navGroups: { id: string; label: string; items: NavigationItem[] }[] = [
  {
    id: "operasional",
    label: "OPERASIONAL",
    items: [
      { id: "command-center", label: "Command Center", href: "/", icon: "◈" },
      { id: "portal-saksi", label: "Portal Saksi Lapangan", href: "/portal-saksi", icon: "⌖" },
    ],
  },
  {
    id: "manajemen",
    label: "MANAJEMEN",
    items: [
      { id: "personel", label: "Personel", href: "/personel", icon: "♙" },
      { id: "organisasi", label: "Organisasi", href: "/organisasi", icon: "♧" },
      { id: "academy", label: "BSNPG Academy", href: "/academy", icon: "▣" },
      { id: "kegiatan", label: "Kegiatan", href: "/kegiatan", icon: "◷" },
      { id: "laporan", label: "Laporan", href: "/laporan", icon: "▤" },
      { id: "dokumen", label: "Dokumen", href: "/dokumen", icon: "▱" },
    ],
  },
  {
    id: "intelligence",
    label: "INTELLIGENCE",
    items: [
      { id: "ai-assistant", label: "AI Assistant", href: "/ai-assistant", icon: "✦" },
    ],
  },
];

const items = navGroups.flatMap((group) => group.items);

export function UnifiedModuleFrame({
  email,
  activeModule,
  children,
  demoMode = false,
}: {
  email: string;
  activeModule: UnifiedModule;
  children: ReactNode;
  demoMode?: boolean;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isAssistant = activeModule === "ai-assistant";

  const navLink = (item: (typeof items)[number], mobile = false) => {
    const active = item.id === activeModule;
    return (
      <Link
        key={item.id}
        href={item.href}
        title={sidebarCollapsed && !mobile ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        onClick={() => setDrawerOpen(false)}
        className={
          "flex w-full items-center rounded-xl border-l-2 text-sm font-semibold transition " +
          (sidebarCollapsed && !mobile ? "justify-center px-2 py-3" : "gap-3 px-3 py-3") +
          (active
            ? " border-[#D7B653] bg-[#1A3453] text-white shadow-sm"
            : " border-transparent text-slate-400 hover:bg-white/5 hover:text-white")
        }
      >
        <span className="w-6 shrink-0 text-center text-base" aria-hidden="true">{item.icon}</span>
        {(!sidebarCollapsed || mobile) && <span className="min-w-0 flex-1">{item.label}</span>}
        {item.id === "ai-assistant" && (!sidebarCollapsed || mobile) && (
          <span className="rounded-full border border-[#806B39] bg-[#40371F] px-2 py-0.5 text-[9px] font-extrabold text-[#E9D08A]">AI</span>
        )}
      </Link>
    );
  };

  return (
    <div className="command-shell min-h-screen bg-[#071426] text-[#F2F6FC]">
      <header className="sticky top-0 z-40 border-b border-[#29415F] bg-[#071426]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1680px] items-center gap-3 px-3 py-3 sm:px-4 md:px-7">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka navigasi"
            aria-expanded={drawerOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#29415F] bg-[#10243D] text-lg text-[#E5C76B] hover:bg-[#1A3453] md:hidden"
          >
            ☰
          </button>
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <BSNPGLogo size={42} priority />
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-[.08em] text-[#EEF3FA]">BSNPG <span className="text-[#D7B653]">ONE</span></span>
              <span className="hidden text-[10px] font-medium tracking-wide text-slate-400 sm:block">SISTEM OPERASI SAKSI · DKI JAKARTA</span>
            </span>
          </Link>
          <div className="hidden shrink-0 items-center gap-2 rounded-full border border-[#29415F] bg-[#10243D] px-3 py-1.5 text-[9px] font-extrabold tracking-[.14em] text-[#B6C5D8] sm:flex">
            <span className={"h-1.5 w-1.5 rounded-full " + (isAssistant ? "bg-indigo-500" : "bg-emerald-500")} />
            {demoMode ? "MODE UJI" : isAssistant ? "AI ASSISTANT" : "MODE TERINTEGRASI"}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden max-w-[180px] truncate text-xs text-slate-500 lg:block">{email || "Akun BSNPG"}</span>
            <form action={signOut}>
              <button type="submit" className="rounded-lg border border-[#29415F] bg-[#10243D] px-3 py-2 text-xs font-semibold text-[#D6E0ED] transition hover:bg-[#1A3453]">Keluar</button>
            </form>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Tutup navigasi" onClick={() => setDrawerOpen(false)} className="absolute inset-0 h-full w-full bg-slate-950/45 backdrop-blur-[2px]" />
          <aside className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col overflow-y-auto border-r border-[#29415F] bg-[#0B1B30] p-4 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5"><BSNPGLogo size={38}/><div><p className="text-sm font-extrabold text-[#10213d]">BSNPG ONE</p><p className="text-[9px] font-semibold uppercase tracking-[.14em] text-slate-400">Navigasi utama</p></div></div>
              <button type="button" aria-label="Tutup navigasi" onClick={() => setDrawerOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#29415F] bg-[#10243D] text-lg text-[#DCE6F2]">×</button>
            </div>
            <nav aria-label="Navigasi utama mobile" className="space-y-5">
              {navGroups.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="px-3 text-[9px] font-bold tracking-[.18em] text-[#D7B653]">{group.label}</p>
                  {group.items.map((item) => navLink(item, true))}
                </div>
              ))}
            </nav>
            <div className="mt-auto pt-6"><div className="rounded-xl border border-[#29415F] bg-[#10243D] p-3 text-xs leading-5 text-slate-400">Satu portal BSNPG ONE. Data dan tindakan mengikuti sumber data serta hak akses akun yang sedang aktif.</div></div>
          </aside>
        </div>
      )}

      <div className="mx-auto max-w-[1680px] px-3 pb-5 pt-3 sm:px-4 md:px-7 md:pb-7 md:pt-5">
        <div className={"grid min-w-0 gap-4 md:gap-5 " + (sidebarCollapsed ? "md:grid-cols-[76px_minmax(0,1fr)]" : "md:grid-cols-[236px_minmax(0,1fr)]")}>
          <aside className="hidden min-w-0 md:block">
            <div className="sticky top-[88px] space-y-4">
              <section className={"rounded-2xl border border-[#29415F] bg-gradient-to-br from-[#17365B] to-[#0B1B30] text-white shadow-xl shadow-black/20 " + (sidebarCollapsed ? "p-2.5" : "p-4")}>
                <div className={"flex items-center " + (sidebarCollapsed ? "justify-center" : "justify-between gap-2")}>
                  {!sidebarCollapsed && <span className="text-[9px] font-bold uppercase tracking-[.2em] text-[#e7c35e]">Pusat Komando</span>}
                  <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? "Perluas sidebar" : "Lipat sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? "Perluas sidebar" : "Lipat sidebar"} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm text-white/80 transition hover:bg-white/10 hover:text-white">{sidebarCollapsed ? "›" : "‹"}</button>
                </div>
                {!sidebarCollapsed && <><div className="mt-2 text-lg font-bold leading-tight">Operasi Saksi<br/>DKI Jakarta</div><div className="mt-3 flex items-center gap-2 text-[10px] text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Satu ruang kerja terpadu</div></>}
              </section>
              <nav aria-label="Menu modul desktop" className="space-y-5">
                {navGroups.map((group) => (
                  <div key={group.id} className="space-y-1.5">
                    {!sidebarCollapsed && <p className="px-3 text-[9px] font-bold tracking-[.18em] text-[#8995A6]">{group.label}</p>}
                    {group.items.map((item) => navLink(item))}
                  </div>
                ))}
              </nav>
              {!sidebarCollapsed && <section className="rounded-xl border border-[#29415F] bg-[#10243D] p-4"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Keterangan data</div><p className="mt-2 text-xs leading-5 text-slate-500">Modul dikelola dalam satu portal BSNPG ONE. Data dan tindakan mengikuti sumber data serta hak akses akun yang sedang aktif.</p></section>}
            </div>
          </aside>
          <section className="unified-module-content min-w-0 space-y-4 sm:space-y-5">
            {demoMode && <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#806B39] bg-[#28251B] px-3 py-2.5 text-xs text-[#E7D49D] sm:px-4"><span><strong>AKUN UJI ·</strong> Data contoh dan simulasi lokal. Database produksi tidak diakses.</span><span className="rounded-full border border-[#806B39] bg-[#3A321D] px-2.5 py-1 font-bold tracking-wide">READ ONLY</span></div>}
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
