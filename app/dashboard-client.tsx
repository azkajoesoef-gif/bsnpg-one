"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { signOut } from "@/app/actions/auth";

const statisticCards = [
  { key: "members", title: "Total Personel", detail: "Data personel terdaftar", icon: "♙", href: "/personel", tone: "blue" },
  { key: "departments", title: "Unit Organisasi", detail: "Struktur organisasi", icon: "⌘", href: "/organisasi", tone: "gold" },
  { key: "activities", title: "Program & Kegiatan", detail: "Agenda organisasi", icon: "◷", href: "/kegiatan", tone: "green" },
  { key: "trainings", title: "Program Academy", detail: "Pengembangan kapasitas", icon: "▣", href: "/academy", tone: "violet" },
] as const;
type StatisticKey = (typeof statisticCards)[number]["key"];
type StatisticValue = { count: number | null; error: boolean };
type ActivityRow = { id: string; title: string; status: string | null; activity_date: string | null; location: string | null };

const menus = [
  { name: "Dashboard", icon: "◫", href: "/" },
  { name: "Personel", icon: "♙", href: "/personel" },
  { name: "Organisasi", icon: "⌘", href: "/organisasi" },
  { name: "BSNPG Academy", icon: "▣", href: "/academy" },
  { name: "Kegiatan", icon: "◷", href: "/kegiatan" },
  { name: "Laporan", icon: "▤", href: "/laporan" },
  { name: "Dokumen", icon: "▱", href: "/dokumen" },
];

function exportDashboardReport(values: Record<StatisticKey, StatisticValue>, activities: ActivityRow[]) {
  const rows = [
    ["Indikator", "Jumlah", "Status"],
    ...statisticCards.map((card) => {
      const value = values[card.key];
      return [card.title, value.error || value.count === null ? "Tidak tersedia" : String(value.count), value.error ? "Data tidak tersedia" : "Data Supabase"];
    }),
    [],
    ["Kegiatan", "Status", "Tanggal", "Lokasi"],
    ...activities.map((a) => [a.title, a.status || "", a.activity_date || "", a.location || ""]),
  ];
  const csv = rows.map((row) => row.map((field) => {
    const value = String(field ?? "");
    const safe = /^[=+@\\-\\t\\r]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\\r\\n");
  const url = URL.createObjectURL(new Blob(["\\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "bsnpg-one-ringkasan-dashboard.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(15,23,42,0.035)] ${className}`}>{children}</section>;
}

function EmptyChart({ label }: { label: string }) {
  return <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center text-sm text-slate-400">{label}</div>;
}

export function DashboardClient({ email }: { email: string }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statistics, setStatistics] = useState<Record<StatisticKey, StatisticValue>>({
    members: { count: null, error: false }, departments: { count: null, error: false },
    activities: { count: null, error: false }, trainings: { count: null, error: false },
  });
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [activitiesError, setActivitiesError] = useState(false);
  const [statisticsLoading, setStatisticsLoading] = useState(true);

  const routes = [...menus, { name: "AI Assistant", icon: "✦", href: "/ai-assistant" }];
  const filteredRoutes = routes.filter((route) => route.name.toLocaleLowerCase("id-ID").includes(searchTerm.trim().toLocaleLowerCase("id-ID")));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [members, departments, activityCount, trainings, activityRows] = await Promise.all([
          supabase.from("members").select("*", { count: "exact", head: true }),
          supabase.from("departments").select("*", { count: "exact", head: true }),
          supabase.from("activities").select("*", { count: "exact", head: true }),
          supabase.from("trainings").select("*", { count: "exact", head: true }),
          supabase.from("activities").select("id,title,status,activity_date,location").order("activity_date", { ascending: false }).limit(100),
        ]);
        if (cancelled) return;
        setStatistics({
          members: { count: members.count, error: Boolean(members.error) },
          departments: { count: departments.count, error: Boolean(departments.error) },
          activities: { count: activityCount.count, error: Boolean(activityCount.error) },
          trainings: { count: trainings.count, error: Boolean(trainings.error) },
        });
        setActivities(activityRows.data ?? []);
        setActivitiesError(Boolean(activityRows.error));
      } catch {
        if (cancelled) return;
        setStatistics({
          members: { count: null, error: true }, departments: { count: null, error: true },
          activities: { count: null, error: true }, trainings: { count: null, error: true },
        });
        setActivitiesError(true);
      } finally {
        if (!cancelled) setStatisticsLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const statusSummary = useMemo(() => {
    const map = new Map<string, number>();
    activities.forEach((activity) => {
      const status = (activity.status || "Belum ditentukan").trim();
      map.set(status, (map.get(status) || 0) + 1);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [activities]);

  const monthlySummary = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: date.toLocaleDateString("id-ID", { month: "short" }), count: 0 };
    });
    const byKey = new Map(months.map((month) => [month.key, month]));
    activities.forEach((activity) => {
      if (!activity.activity_date) return;
      const month = byKey.get(activity.activity_date.slice(0, 7));
      if (month) month.count += 1;
    });
    return months;
  }, [activities]);

  const maxMonthly = Math.max(1, ...monthlySummary.map((m) => m.count));
  const knownCounts = statisticCards.map((card) => statistics[card.key].count);
  const allCountsKnown = !statisticsLoading && statisticCards.every((card) => !statistics[card.key].error && statistics[card.key].count !== null);
  const totalRecords = allCountsKnown ? knownCounts.reduce<number>((sum, value) => sum + (value ?? 0), 0) : null;
  const recentActivities = activities.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#f3f5f9] text-slate-800 md:flex">
      <aside className="hidden min-h-screen w-[258px] shrink-0 flex-col bg-[#101c35] text-white md:flex">
        <div className="border-b border-white/10 px-7 py-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4c542] text-xl font-black text-[#101c35]">B</div>
            <div><h1 className="text-lg font-bold tracking-wide">BSNPG ONE</h1><p className="text-[11px] text-slate-400">Command & Management System</p></div>
          </div>
        </div>
        <p className="px-6 pb-3 pt-7 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">Menu Utama</p>
        <nav className="space-y-1 px-3">
          {menus.map((menu) => <Link key={menu.name} href={menu.href} aria-current={menu.name === "Dashboard" ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${menu.name === "Dashboard" ? "bg-[#f4c542] font-semibold text-[#101c35] shadow-lg shadow-black/10" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}><span className="w-6 text-lg">{menu.icon}</span>{menu.name}</Link>)}
        </nav>
        <p className="px-6 pb-3 pt-8 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">Sistem</p>
        <nav className="px-3"><Link href="/ai-assistant" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/5"><span className="w-6 text-lg">✦</span>AI Assistant</Link></nav>
        <div className="mt-auto p-5"><div className="rounded-2xl border border-white/10 bg-white/5 p-4"><p className="mb-2 text-[10px] uppercase tracking-widest text-[#f4c542]">BSNPG DKI Jakarta</p><p className="text-sm font-semibold">Satu Data, Satu Komando</p><p className="mt-2 text-xs leading-5 text-slate-400">Platform koordinasi dan administrasi organisasi.</p></div></div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur md:px-9">
          <div><p className="text-[11px] font-semibold uppercase tracking-[1.8px] text-slate-400">Badan Saksi Nasional Partai Golkar</p><h2 className="mt-1 text-lg font-bold text-[#101c35]">Dashboard Eksekutif</h2></div>
          <div className="flex items-center gap-2 md:gap-4">
            <button type="button" onClick={() => setSearchOpen(true)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-500 hover:bg-slate-50">⌕ <span className="hidden sm:inline">Cari modul</span></button>
            <div className="hidden items-center gap-2 sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#101c35] text-sm font-bold text-[#f4c542]">{email ? email[0].toUpperCase() : "U"}</div><div><p className="text-xs font-semibold">Akun aktif</p><p className="max-w-[150px] truncate text-[11px] text-slate-400">{email || "BSNPG DKI Jakarta"}</p></div></div>
            <form action={signOut}><button type="submit" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">Keluar</button></form>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] space-y-6 p-5 md:p-9">
          <section className="relative overflow-hidden rounded-3xl bg-[#101c35] p-6 text-white shadow-xl shadow-slate-900/10 md:p-8">
            <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border-[38px] border-white/[0.035]"></div><div className="pointer-events-none absolute -right-2 -bottom-40 h-72 w-72 rounded-full border-[1px] border-[#f4c542]/20"></div>
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#f4c542]/30 bg-[#f4c542]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.6px] text-[#f4c542]"><span className="h-1.5 w-1.5 rounded-full bg-[#f4c542]"></span>Executive Overview · DKI Jakarta</div><h1 className="text-2xl font-bold leading-tight tracking-tight md:text-4xl">Pusat Kendali<br className="hidden md:block"/> Organisasi BSNPG</h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Pantau data personel, struktur organisasi, kegiatan, dan pengembangan kapasitas dalam satu ruang kendali terintegrasi.</p></div>
              <div className="flex flex-wrap gap-2"><button type="button" onClick={() => exportDashboardReport(statistics, activities)} className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">↓ Ekspor Ringkasan</button><Link href="/kegiatan" className="rounded-xl bg-[#f4c542] px-5 py-3 text-sm font-bold text-[#101c35] hover:bg-[#ffda66]">＋ Buat Kegiatan</Link></div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {statisticCards.map((card) => {
              const value = statistics[card.key];
              const iconTone = card.tone === "blue" ? "bg-blue-50 text-blue-700" : card.tone === "gold" ? "bg-amber-50 text-amber-700" : card.tone === "green" ? "bg-emerald-50 text-emerald-700" : "bg-violet-50 text-violet-700";
              return <Link href={card.href} key={card.key} className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:border-[#e7c14d] hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{card.title}</p><p className="mt-3 text-3xl font-bold tracking-tight text-[#101c35]">{statisticsLoading ? "…" : value.error ? "—" : (value.count ?? 0).toLocaleString("id-ID")}</p><p className="mt-1 text-[11px] text-slate-400">{statisticsLoading ? "Mengambil data…" : value.error ? "Data belum tersedia" : card.detail}</p></div><span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${iconTone}`}>{card.icon}</span></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-400 group-hover:text-[#9b770d]"><span>Lihat detail</span><span>↗</span></div></Link>;
            })}
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Panel className="p-5 md:p-6 xl:col-span-2">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[1.7px] text-slate-400">Aktivitas organisasi</p><h3 className="mt-1 text-lg font-bold text-[#101c35]">Tren Kegiatan</h3><p className="mt-1 text-xs text-slate-500">Jumlah kegiatan berdasarkan tanggal pelaksanaan · 6 bulan terakhir</p></div><span className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-500">DATA AKTUAL</span></div>
              {activitiesError ? <EmptyChart label="Data kegiatan belum dapat dimuat. Periksa koneksi dan izin akses." /> : activities.length === 0 ? <EmptyChart label="Belum ada data kegiatan untuk divisualisasikan." /> : <div className="pt-2"><div className="flex h-44 items-end gap-3 border-b border-l border-slate-200 px-3 pb-0 pt-3 sm:gap-6">{monthlySummary.map((month) => <div key={month.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-semibold text-slate-500">{month.count || ""}</span><div className="flex w-full flex-1 items-end"><div title={`${month.label}: ${month.count} kegiatan`} className="w-full rounded-t-md bg-gradient-to-t from-[#17345d] to-[#e6bd43] transition-all" style={{ height: `${Math.max(month.count ? 10 : 2, (month.count / maxMonthly) * 100)}%`, opacity: month.count ? 1 : 0.16 }}></div></div><span className="pb-2 text-[10px] font-medium capitalize text-slate-400">{month.label}</span></div>)}</div><p className="mt-3 text-[10px] text-slate-400">Grafik dihitung dari tanggal kegiatan yang tersimpan. Bulan tanpa kegiatan ditampilkan nol.</p></div>}
            </Panel>
            <Panel className="p-5 md:p-6">
              <p className="text-[10px] font-bold uppercase tracking-[1.7px] text-slate-400">Status pelaksanaan</p><h3 className="mt-1 text-lg font-bold text-[#101c35]">Komposisi Kegiatan</h3><p className="mt-1 text-xs text-slate-500">Distribusi status dari data kegiatan</p>
              {activitiesError ? <div className="mt-5"><EmptyChart label="Status kegiatan belum dapat dimuat." /></div> : statusSummary.length === 0 ? <div className="mt-5"><EmptyChart label="Belum ada data status kegiatan." /></div> : <div className="mt-5 space-y-4">{statusSummary.map(([status, count], index) => { const colors = ["bg-[#17345d]", "bg-[#e6bd43]", "bg-emerald-500", "bg-violet-500", "bg-sky-500"]; const total = statusSummary.reduce((sum, item) => sum + item[1], 0); return <div key={status}><div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="truncate font-medium text-slate-600">{status}</span><span className="font-bold text-[#101c35]">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${colors[index]}`} style={{ width: `${(count / total) * 100}%` }} /></div></div>})}<p className="pt-1 text-[10px] text-slate-400">Total {statusSummary.reduce((sum, item) => sum + item[1], 0)} kegiatan terdata pada daftar yang dimuat.</p></div>}
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Panel className="p-5 md:p-6">
              <div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[1.7px] text-slate-400">Peta organisasi</p><h3 className="mt-1 text-lg font-bold text-[#101c35]">Struktur Koordinasi</h3><p className="mt-1 text-xs text-slate-500">Ringkasan hierarki berdasarkan unit terdaftar</p></div>
              <div className="flex flex-col items-center"><div className="w-full max-w-[210px] rounded-xl bg-[#101c35] px-4 py-3 text-center text-white shadow-md"><p className="text-[9px] font-bold uppercase tracking-widest text-[#f4c542]">Pusat koordinasi</p><p className="mt-1 text-sm font-bold">Pimpinan BSNPG</p></div><div className="h-6 w-px bg-slate-300"></div><div className="h-px w-[76%] bg-slate-300"></div><div className="grid w-full grid-cols-3 gap-2">{[0,1,2].map((i) => <div key={i} className="flex flex-col items-center"><div className="h-4 w-px bg-slate-300"></div><div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1 py-3 text-center"><p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Unit</p><p className="mt-1 text-[11px] font-semibold text-slate-700">Organisasi</p></div></div>)}</div><p className="mt-4 text-center text-[11px] leading-5 text-slate-400">{statisticsLoading ? "Menghitung unit…" : statistics.departments.error ? "Jumlah unit belum dapat diverifikasi." : `${(statistics.departments.count ?? 0).toLocaleString("id-ID")} unit organisasi tercatat pada basis data.`}</p><Link href="/organisasi" className="mt-4 text-xs font-bold text-[#92700c] hover:underline">Kelola struktur organisasi →</Link></div>
            </Panel>
            <Panel className="p-5 md:p-6 xl:col-span-2">
              <div className="mb-5 flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[1.7px] text-slate-400">Pemantauan operasional</p><h3 className="mt-1 text-lg font-bold text-[#101c35]">Kegiatan Terbaru</h3><p className="mt-1 text-xs text-slate-500">Daftar kegiatan terakhir dari basis data</p></div><Link href="/kegiatan" className="text-xs font-bold text-[#92700c] hover:underline">Semua kegiatan →</Link></div>
              {activitiesError ? <EmptyChart label="Daftar kegiatan belum dapat dimuat." /> : recentActivities.length === 0 ? <EmptyChart label="Belum ada kegiatan. Kegiatan baru akan muncul di panel ini." /> : <div className="divide-y divide-slate-100">{recentActivities.map((activity) => <div key={activity.id} className="flex flex-col justify-between gap-2 py-3 first:pt-0 sm:flex-row sm:items-center"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{activity.title}</p><p className="mt-1 text-[11px] text-slate-400">{activity.activity_date ? new Date(activity.activity_date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Tanggal belum ditentukan"}{activity.location ? ` · ${activity.location}` : ""}</p></div><span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold text-slate-600">{activity.status || "Belum ditentukan"}</span></div>)}</div>}
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[{ title: "Manajemen Personel", desc: "Data dan administrasi personel", href: "/personel", icon: "♙" }, { title: "Organisasi", desc: "Struktur dan unit organisasi", href: "/organisasi", icon: "⌘" }, { title: "Pusat Laporan", desc: "Pencatatan dan monitoring laporan", href: "/laporan", icon: "▤" }, { title: "Repositori Dokumen", desc: "Arsip dan dokumen organisasi", href: "/dokumen", icon: "▱" }].map((item) => <Link href={item.href} key={item.href} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#e7c14d] hover:shadow-sm"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101c35] text-lg text-[#f4c542]">{item.icon}</span><span><span className="block text-xs font-bold text-[#101c35]">{item.title}</span><span className="mt-1 block text-[10px] text-slate-400">{item.desc}</span></span><span className="ml-auto text-slate-300">↗</span></Link>)}
          </section>

          <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-[10px] text-slate-400 sm:flex-row"><p>BSNPG ONE · Platform Manajemen Organisasi</p><p>Prototype · Lingkungan Pengembangan</p></footer>
        </div>
      </main>

      {searchOpen && <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 p-4 pt-[12vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="dashboard-search-title" className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 id="dashboard-search-title" className="font-bold text-[#101c35]">Cari modul BSNPG ONE</h2><button type="button" onClick={() => setSearchOpen(false)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button></div><input autoFocus value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Ketik nama modul..." className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#d6ad34]" /><div className="mt-3 max-h-72 overflow-y-auto">{filteredRoutes.map((route) => <Link key={route.href} href={route.href} onClick={() => setSearchOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-slate-50"><span className="w-6 text-lg">{route.icon}</span>{route.name}<span className="ml-auto text-slate-300">↗</span></Link>)}{filteredRoutes.length === 0 && <p className="p-4 text-center text-sm text-slate-400">Modul tidak ditemukan.</p>}</div></section></div>}
    </div>
  );
}
