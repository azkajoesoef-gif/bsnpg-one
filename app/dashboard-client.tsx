
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { signOut } from "@/app/actions/auth";

const statisticCards = [
  {
    key: "members",
    title: "Total Personel",
    detail: "Basis data personel",
    icon: "♙",
  },
  {
    key: "departments",
    title: "Unit Organisasi",
    detail: "Struktur & administrasi",
    icon: "♧",
  },
  {
    key: "activities",
    title: "Program & Kegiatan",
    detail: "Pengelolaan kegiatan",
    icon: "◷",
  },
  {
    key: "trainings",
    title: "Progres Akademi",
    detail: "Pelatihan & pengembangan",
    icon: "▣",
  },
] as const;

type StatisticKey = (typeof statisticCards)[number]["key"];
type StatisticValue = { count: number | null; error: boolean };

const menus = [
  { name: "Dashboard", icon: "◫", href: "/" },
  { name: "Personel", icon: "♙", href: "/personel" },
  { name: "Organisasi", icon: "♧", href: "/organisasi" },
  { name: "BSNPG Academy", icon: "▣", href: "/academy" },
  { name: "Kegiatan", icon: "◷", href: "/kegiatan" },
  { name: "Laporan", icon: "▤", href: "/laporan" },
  { name: "Dokumen", icon: "▱", href: "/dokumen" },
];

const searchableRoutes = [
  ...menus,
  { name: "AI Assistant", icon: "✦", href: "/ai-assistant" },
];

function exportDashboardReport(
  cards: typeof statisticCards,
  values: Record<StatisticKey, StatisticValue>
) {
  const rows = [
    ["Metric", "Value", "Status"],
    ...cards.map((card) => {
      const statistic = values[card.key];
      return [
        card.title,
        statistic.error || statistic.count === null ? "Unavailable" : String(statistic.count),
        statistic.error ? "Live data unavailable" : "Live Supabase count",
      ];
    }),
  ];
  const csv = rows
    .map((row) => row.map((field) => {
      const safeField = /^[=+@]/.test(field) || field.startsWith("-") || field.startsWith("\t") || field.startsWith("\r") ? `'${field}` : field;
      return `"${safeField.replaceAll('"', '""')}"`;
    }).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "bsnpg-one-dashboard-summary.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DashboardClient({ email }: { email: string }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statistics, setStatistics] = useState<Record<StatisticKey, StatisticValue>>({
    members: { count: null, error: false },
    departments: { count: null, error: false },
    activities: { count: null, error: false },
    trainings: { count: null, error: false },
  });
  const [statisticsLoading, setStatisticsLoading] = useState(true);
  const filteredRoutes = searchableRoutes.filter((route) =>
    route.name.toLocaleLowerCase("id-ID").includes(searchTerm.trim().toLocaleLowerCase("id-ID"))
  );

  useEffect(() => {
    let cancelled = false;

    const loadStatistics = async () => {
      try {
        const [members, departments, activities, trainings] = await Promise.all([
          supabase.from("members").select("*", { count: "exact", head: true }),
          supabase.from("departments").select("*", { count: "exact", head: true }),
          supabase.from("activities").select("*", { count: "exact", head: true }),
          supabase.from("trainings").select("*", { count: "exact", head: true }),
        ]);

        if (cancelled) return;

        setStatistics({
          members: { count: members.count, error: Boolean(members.error) },
          departments: {
            count: departments.count,
            error: Boolean(departments.error),
          },
          activities: { count: activities.count, error: Boolean(activities.error) },
          trainings: { count: trainings.count, error: Boolean(trainings.error) },
        });
      } catch {
        if (cancelled) return;

        setStatistics({
          members: { count: null, error: true },
          departments: { count: null, error: true },
          activities: { count: null, error: true },
          trainings: { count: null, error: true },
        });
      } finally {
        if (!cancelled) setStatisticsLoading(false);
      }
    };

    void loadStatistics();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-800 flex">
      {/* Sidebar */}
      <aside className="w-[250px] bg-[#101c35] text-white min-h-screen hidden md:flex flex-col">
        <div className="px-7 py-8 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#f4c542] flex items-center justify-center text-[#101c35] font-black text-xl">
              B
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">BSNPG ONE</h1>
              <p className="text-xs text-slate-400">Sistem Manajemen</p>
            </div>
          </div>
        </div>

        <div className="px-6 pt-7 pb-3 text-[10px] uppercase tracking-[2px] text-slate-500 font-bold">
          Menu Utama
        </div>

        <nav className="px-3 space-y-1">
          {menus.map((menu) => (
            <Link
              key={menu.name}
              href={menu.href}
              aria-current={menu.name === "Dashboard" ? "page" : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                menu.name === "Dashboard"
                  ? "bg-[#f4c542] text-[#101c35] font-semibold"
                  : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <span className="text-lg w-6">{menu.icon}</span>
              {menu.name}
            </Link>
          ))}
        </nav>

        <div className="px-6 pt-8 pb-3 text-[10px] uppercase tracking-[2px] text-slate-500 font-bold">
          Sistem
        </div>

        <nav className="px-3">
          <Link
            href="/ai-assistant"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-300 hover:bg-white/5"
          >
            <span className="text-lg w-6">✦</span>
            AI Assistant
          </Link>
        </nav>

        <div className="mt-auto p-5">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
            <div className="text-xs text-slate-400 mb-2">BSNPG ONE</div>
            <div className="text-sm font-semibold">Platform Organisasi</div>
            <div className="text-xs text-slate-500 mt-2">
              Manajemen Terintegrasi
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-5 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400 mb-1">BSNPG DKI Jakarta</p>
            <h2 className="text-xl font-bold">Dashboard</h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:block border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-500 hover:bg-slate-50"
            >
              ◉ Cari
            </button>
            <details className="relative">
              <summary aria-label="Notifikasi" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200">
                ♧
              </summary>
              <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg">
                <p className="font-semibold text-slate-800">Notifikasi</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">Pusat notifikasi demo. Notifikasi langsung belum dikonfigurasi.</p>
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Tidak ada notifikasi baru.</p>
              </div>
            </details>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#101c35] text-white flex items-center justify-center font-bold">
                {email ? email[0].toUpperCase() : "U"}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">Masuk</p>
                <p className="text-xs text-slate-400">
                  {email || "BSNPG DKI Jakarta"}
                </p>
              </div>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                Keluar
              </button>
            </form>
          </div>
        </header>

        {/* Content */}
        <div className="p-5 md:p-10 max-w-[1600px] mx-auto">
          <div className="flex flex-col lg:flex-row justify-between gap-4 mb-8">
            <div>
              <p className="text-slate-500 text-sm mb-2">
                Overview &amp; Management
              </p>
              <h1 className="text-3xl font-bold tracking-tight">
                Selamat datang di BSNPG ONE
              </h1>
              <p className="text-slate-500 mt-2 text-sm">
                Platform manajemen organisasi terintegrasi.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => exportDashboardReport(statisticCards, statistics)}
                className="bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm font-medium hover:bg-slate-50"
              >
                ↓ Ekspor Laporan
              </button>
              <Link
                href="/kegiatan"
                className="bg-[#101c35] text-white px-5 py-3 rounded-xl text-sm font-medium hover:bg-[#1b2d50]"
              >
                + Kegiatan Baru
              </Link>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {statisticCards.map((item) => {
              const statistic = statistics[item.key];

              return (
                <div
                  key={item.key}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-slate-500">{item.title}</p>
                      <h3 className="text-3xl font-bold mt-4">
                        {statisticsLoading
                          ? "…"
                          : statistic.error
                            ? "—"
                            : (statistic.count ?? 0).toLocaleString("id-ID")}
                      </h3>
                    </div>
                    <div className="w-12 h-12 bg-[#f4c542]/20 text-[#101c35] rounded-xl flex items-center justify-center text-xl">
                      {item.icon}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-4">
                    {statisticsLoading
                      ? "Memuat…"
                      : statistic.error
                        ? "Data tidak dapat dimuat"
                        : item.detail}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Main panels */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-bold text-lg">Platform Modules</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Access your organizational workspace
                  </p>
                </div>
                <span className="text-xs text-slate-400">Overview</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: "Personnel Management",
                    desc: "Personnel profiles and administrative records",
                    icon: "♙",
                    href: "/personel",
                  },
                  {
                    title: "Organization",
                    desc: "Organizational structure and unit management",
                    icon: "♧",
                    href: "/organisasi",
                  },
                  {
                    title: "BSNPG Academy",
                    desc: "Learning, training and competency development",
                    icon: "▣",
                    href: "/academy",
                  },
                  {
                    title: "Activity Management",
                    desc: "Planning, documentation and activity tracking",
                    icon: "◷",
                    href: "/kegiatan",
                  },
                  {
                    title: "Reporting Center",
                    desc: "Reports, monitoring and documentation",
                    icon: "▤",
                    href: "/laporan",
                  },
                  {
                    title: "Document Repository",
                    desc: "Centralized document management",
                    icon: "▱",
                    href: "/dokumen",
                  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#f4c542] hover:bg-[#fffdf5] transition group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#101c35] text-[#f4c542] flex items-center justify-center text-xl">
                        {item.icon}
                      </div>
                      <div>
                        <h4 className="font-semibold group-hover:text-[#a67c00]">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-2 leading-5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Panel */}
            <div className="space-y-6">
              <div className="bg-[#101c35] text-white rounded-2xl p-7">
                <div className="flex justify-between items-center">
                  <span className="text-[#f4c542] text-sm font-semibold">
                    BSNPG ONE
                  </span>
                  <span className="text-xl">✦</span>
                </div>
                <h3 className="text-xl font-bold mt-5">
                  AI Organizational Assistant
                </h3>
                <p className="text-sm text-slate-400 mt-3 leading-6">
                  Intelligent assistance for administration, documentation and
                  organizational workflows.
                </p>
                <Link
                  href="/ai-assistant"
                  className="w-full bg-[#f4c542] text-[#101c35] rounded-xl py-3 mt-6 font-semibold text-sm"
                >
                  Open AI Assistant →
                </Link>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h3 className="font-bold">Quick Access</h3>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Frequently used functions
                </p>

                {[
                  { label: "Create activity", href: "/kegiatan" },
                  { label: "Browse documents", href: "/dokumen" },
                  { label: "View organization", href: "/organisasi" },
                  { label: "Open academy", href: "/academy" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="w-full flex justify-between items-center py-3 border-b last:border-0 border-slate-100 text-sm hover:text-[#a67c00]"
                  >
                    {item.label}
                    <span>→</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-400">
            <p>BSNPG ONE · Organizational Management Platform</p>
            <p>Prototype v0.1 · Development Environment</p>
          </div>
        </div>
      </main>

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 p-4 pt-[12vh]" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSearchOpen(false);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="dashboard-search-title" className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h2 id="dashboard-search-title" className="font-bold text-[#101c35]">Search workspace</h2>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button>
            </div>
            <label className="mt-4 block">
              <span className="sr-only">Search modules</span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search modules"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
            <div className="mt-3 divide-y divide-slate-100">
              {filteredRoutes.length ? filteredRoutes.map((route) => (
                <Link key={route.href} href={route.href} onClick={() => setSearchOpen(false)} className="flex items-center gap-3 py-3 text-sm text-slate-700 hover:text-[#8a6800]">
                  <span className="w-6 text-center text-lg">{route.icon}</span>
                  {route.name}
                  <span className="ml-auto text-slate-400">→</span>
                </Link>
              )) : <p className="py-6 text-center text-sm text-slate-500">No matching modules.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
