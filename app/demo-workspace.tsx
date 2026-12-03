"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  demoActivities,
  demoDocuments,
  demoReports,
  type DemoActivity,
  type DemoDocument,
  type DemoReport,
} from "@/lib/prototype-data";
import { signOut } from "@/app/actions/auth";
import { activityCategories, documentCategories, activityStatusStyles, reportStatusStyles, priorityStyles } from "@/lib/master-data";

export type DemoModule = "kegiatan" | "laporan" | "dokumen" | "ai-assistant";

const navigation = [
  { title: "Dashboard", icon: "◫", href: "/" },
  { title: "Personel", icon: "♙", href: "/personel" },
  { title: "Organisasi", icon: "♧", href: "/organisasi" },
  { title: "BSNPG Academy", icon: "▣", href: "/academy" },
  { title: "Kegiatan", icon: "◷", href: "/kegiatan" },
  { title: "Laporan", icon: "▤", href: "/laporan" },
  { title: "Dokumen", icon: "▱", href: "/dokumen" },
  { title: "AI Assistant", icon: "✦", href: "/ai-assistant" },
];

const moduleLabels: Record<DemoModule, string> = {
  kegiatan: "Kegiatan",
  laporan: "Laporan",
  dokumen: "Dokumen",
  "ai-assistant": "AI Assistant",
};

function downloadText(filename: string, text: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DemoBanner() {
  return (
    <div className="mb-5 flex flex-col gap-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
      <span className="font-semibold">MODE DEMO · Data dan perubahan hanya simulasi lokal.</span>
      <span className="text-xs">Tidak ada perubahan yang disimpan ke Supabase.</span>
    </div>
  );
}

export function DemoWorkspace({ module, email }: { module: DemoModule; email: string }) {
  const [activities, setActivities] = useState<DemoActivity[]>(demoActivities);
  const [reports] = useState<DemoReport[]>(demoReports);
  const [documents, setDocuments] = useState<(DemoDocument & { file?: File })[]>(demoDocuments);
  const [activitySearch, setActivitySearch] = useState("");
  const [activityStatus, setActivityStatus] = useState("");
  const [reportSearch, setReportSearch] = useState("");
  const [documentSearch, setDocumentSearch] = useState("");
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [showDocumentForm, setShowDocumentForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const filteredActivities = activities.filter((activity) => {
    const matchesText = `${activity.title} ${activity.category} ${activity.location}`
      .toLocaleLowerCase("id-ID")
      .includes(activitySearch.trim().toLocaleLowerCase("id-ID"));
    return matchesText && (!activityStatus || activity.status === activityStatus);
  });
  const filteredReports = reports.filter((report) =>
    `${report.title} ${report.category} ${report.status}`
      .toLocaleLowerCase("id-ID")
      .includes(reportSearch.trim().toLocaleLowerCase("id-ID"))
  );
  const filteredDocuments = documents.filter((document) =>
    `${document.title} ${document.category} ${document.description}`
      .toLocaleLowerCase("id-ID")
      .includes(documentSearch.trim().toLocaleLowerCase("id-ID"))
  );

  const title = moduleLabels[module];

  function createActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return;
    const item: DemoActivity = {
      id: `demo-activity-${crypto.randomUUID()}`,
      title,
      category: String(formData.get("category") ?? "Umum").trim() || "Umum",
      date: String(formData.get("date") ?? ""),
      location: String(formData.get("location") ?? "").trim() || "Belum ditentukan",
      status: "Direncanakan",
      summary: String(formData.get("summary") ?? "").trim() || "Catatan demo.",
    };
    setActivities((current) => [item, ...current]);
    setShowActivityForm(false);
    setNotice("Kegiatan demo ditambahkan. Perubahan ini hanya berlaku selama sesi browser.");
  }

  function createDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = form.elements.namedItem("file");
    const selectedFile = file instanceof HTMLInputElement ? file.files?.[0] : undefined;
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const item: DemoDocument & { file?: File } = {
      id: `demo-document-${crypto.randomUUID()}`,
      title,
      category: String(data.get("category") ?? "Dokumen").trim() || "Dokumen",
      date: new Date().toISOString().slice(0, 10),
      description: String(data.get("description") ?? "").trim() || "Dokumen demo lokal.",
      fileName: selectedFile?.name ?? `${title.replace(/\s+/g, "-")}-DEMO.txt`,
      file: selectedFile,
    };
    setDocuments((current) => [item, ...current]);
    setShowDocumentForm(false);
    setNotice("Dokumen demo ditambahkan. File tidak diunggah ke server.");
  }

  function downloadDocument(demoDocument: DemoDocument & { file?: File }) {
    if (demoDocument.file) {
      const url = URL.createObjectURL(demoDocument.file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = demoDocument.file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    downloadText(
      demoDocument.fileName,
      `DOKUMEN DEMO BSNPG ONE\n${demoDocument.title}\n\n${demoDocument.description}\n\nContoh lokal untuk demonstrasi. Bukan dokumen resmi.`
    );
  }

  function exportReports() {
    const rows = [
      ["ID Laporan", "Judul", "Kategori", "Tanggal", "Status", "Prioritas", "Pelapor Demo", "Wilayah", "TPS Demo", "Ringkasan"],
      ...filteredReports.map((report) => [report.id, report.title, report.category, report.date, report.status, report.priority, report.reporter, report.region, report.tps, report.summary]),
    ];
    const csv = rows.map((row) => row.map((field) => {
      const safeField = /^[=+@]/.test(field) || field.startsWith('-') || field.startsWith('\t') || field.startsWith('\r') ? `'${field}` : field;
      return `"${safeField.replaceAll('"', '""')}"`;
    }).join(",")).join("\r\n");
    downloadText("DEMO-laporan-bsnpg-one.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
  }

  async function replyToAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || chatLoading) return;

    const conversation = [...chatMessages, { role: "user" as const, text: prompt }];
    setChatMessages(conversation);
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversation.map((message) => ({
            role: message.role,
            content: message.text,
          })),
        }),
        cache: "no-store",
      });
      const payload = await response.json() as { reply?: string; error?: string; engine?: string };
      if (!response.ok || !payload.reply) {
        throw new Error(payload.error || "Asisten tidak dapat memproses pertanyaan saat ini.");
      }
      const reply = payload.engine === "data"
        ? "Mode Asisten Data (OpenRouter belum dikonfigurasi)\n\n" + payload.reply
        : payload.reply;
      setChatMessages((current) => [...current, { role: "assistant", text: reply }]);
    } catch (error) {
      setChatMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: error instanceof Error ? error.message : "Terjadi kendala saat menghubungi AI Assistant.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="legacy-module-root flex min-h-screen bg-[#f4f6fa] text-slate-800">
      <aside className="hidden min-h-screen w-[250px] flex-col bg-[#101c35] text-white md:flex">
        <div className="border-b border-white/10 px-7 py-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4c542] text-xl font-black text-[#101c35]">B</div>
            <div><h1 className="text-lg font-bold tracking-wide">BSNPG ONE</h1><p className="text-xs text-slate-400">Sistem Manajemen</p></div>
          </div>
        </div>
        <div className="px-6 pb-3 pt-7 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">Menu Utama</div>
        <nav className="space-y-1 px-3">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${item.href === routeFor(module) ? "bg-[#f4c542] font-semibold text-[#101c35]" : "text-slate-300 hover:bg-white/5"}`}>
              <span className="w-6 text-lg">{item.icon}</span>{item.title}
            </Link>
          ))}
        </nav>
        <div className="mt-auto p-5"><div className="rounded-2xl border border-white/10 bg-white/5 p-4"><div className="mb-2 text-xs text-slate-400">BSNPG ONE</div><div className="text-sm font-semibold">Platform Organisasi</div><div className="mt-2 text-xs text-slate-500">Integrated Management</div></div></div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 md:px-10">
          <div><p className="mb-1 text-xs text-slate-400">BSNPG DKI Jakarta</p><h2 className="text-xl font-bold">{title}</h2></div>
          <div className="flex items-center gap-3">
            <div className="hidden max-w-48 truncate text-sm text-slate-600 sm:block">{email}</div>
            <form action={signOut}><button type="submit" className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">Keluar</button></form>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] p-5 md:p-10">
          {module !== "ai-assistant" && <DemoBanner />}
          {notice && <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
          {module === "kegiatan" && (
            <ActivitiesView activities={filteredActivities} allActivities={activities} search={activitySearch} status={activityStatus} onSearch={setActivitySearch} onStatus={setActivityStatus} onCreate={() => setShowActivityForm(true)} onComplete={(id) => setActivities((current) => current.map((item) => item.id === id ? { ...item, status: "Selesai" } : item))} onDelete={(id) => { if (window.confirm("Hapus kegiatan demo ini?")) setActivities((current) => current.filter((item) => item.id !== id)); }} />
          )}
          {module === "laporan" && <ReportsView reports={filteredReports} search={reportSearch} onSearch={setReportSearch} onExport={exportReports} />}
          {module === "dokumen" && <DocumentsView documents={filteredDocuments} search={documentSearch} onSearch={setDocumentSearch} onAdd={() => setShowDocumentForm(true)} onDownload={downloadDocument} />}
          {module === "ai-assistant" && <AssistantView messages={chatMessages} input={chatInput} loading={chatLoading} onInput={setChatInput} onSubmit={replyToAssistant} />}
        </div>
      </main>

      {showActivityForm && <ActivityForm onClose={() => setShowActivityForm(false)} onSubmit={createActivity} />}
      {showDocumentForm && <DocumentForm onClose={() => setShowDocumentForm(false)} onSubmit={createDocument} />}
    </div>
  );
}

function routeFor(module: DemoModule) {
  return `/${module}`;
}

function ActivitiesView({
  activities,
  allActivities,
  search,
  status,
  onSearch,
  onStatus,
  onCreate,
  onComplete,
  onDelete,
}: {
  activities: DemoActivity[];
  allActivities: DemoActivity[];
  search: string;
  status: string;
  onSearch: (value: string) => void;
  onStatus: (value: string) => void;
  onCreate: () => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <PageIntro eyebrow="Program &amp; Aktivitas" title="Manajemen Kegiatan" description="Rencanakan dan pantau aktivitas organisasi." action={<button type="button" onClick={onCreate} className="rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white hover:bg-[#1b2d50]">+ Kegiatan Baru</button>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><Metric label="Total kegiatan demo" value={allActivities.length} /><Metric label="Direncanakan" value={allActivities.filter((item) => item.status === "Direncanakan").length} /><Metric label="Selesai" value={allActivities.filter((item) => item.status === "Selesai").length} /></div>
      <div className="grid grid-cols-1 gap-3 border-y border-slate-200 bg-white p-4 sm:grid-cols-[1fr_220px]"><input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari kegiatan" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /><select value={status} onChange={(event) => onStatus(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">Semua status</option><option>Direncanakan</option><option>Berlangsung</option><option>Selesai</option></select></div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {activities.length === 0 ? <EmptyState title="Tidak ada kegiatan" detail="Ubah pencarian/status atau tambahkan kegiatan demo." /> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Kegiatan</th><th className="px-5 py-3">Kategori</th><th className="px-5 py-3">Tanggal</th><th className="px-5 py-3">Lokasi</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{activities.map((item) => <tr key={item.id}><td className="px-5 py-4"><p className="font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.summary}</p></td><td className="px-5 py-4">{item.category}</td><td className="px-5 py-4">{item.date || "Belum ditentukan"}</td><td className="px-5 py-4">{item.location}</td><td className="px-5 py-4"><span className={"inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset "+(activityStatusStyles[item.status] || "bg-slate-100 text-slate-700 ring-slate-200")}>{item.status}</span></td><td className="px-5 py-4"><div className="flex items-center gap-2">{item.status !== "Selesai" && <button type="button" title="Tandai selesai" aria-label={"Tandai selesai: "+item.title} onClick={() => onComplete(item.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-300"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>}<button type="button" title="Hapus kegiatan" aria-label={"Hapus kegiatan: "+item.title} onClick={() => onDelete(item.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-300"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></div></td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}

function ReportsView({ reports, search, onSearch, onExport }: { reports: DemoReport[]; search: string; onSearch: (value: string) => void; onExport: () => void }) {
  return (
    <div className="space-y-4">
      <PageIntro
        eyebrow="Dokumentasi & Evaluasi"
        title="Pusat Laporan"
        description="Telusuri contoh laporan dan ekspor ringkasan untuk demonstrasi."
        action={
          <button type="button" onClick={onExport} title="Ekspor CSV" aria-label="Ekspor laporan ke CSV"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#10213d] shadow-sm transition hover:border-slate-300 hover:bg-slate-50">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>
            <span className="hidden sm:inline">Ekspor CSV</span>
            <span className="sm:hidden">Ekspor</span>
          </button>
        }
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Metric label="Total laporan lapangan" value={reports.length} />
        <Metric label="Belum selesai" value={reports.filter((report) => report.status !== "Selesai").length} />
        <Metric label="Selesai" value={reports.filter((report) => report.status === "Selesai").length} />
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari laporan" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm sm:max-w-md" />
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {reports.length ? reports.map((report) => (
          <article key={report.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8a6800]">{report.category} · {report.date}</p>
                <h3 className="mt-1.5 font-bold leading-snug text-[#101c35]">{report.title}</h3>
              </div>
              <span className={"inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset "+(reportStatusStyles[report.status] || "bg-slate-100 text-slate-700 ring-slate-200")}>{report.status}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{report.summary}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
              <span className={"rounded-full px-2.5 py-1 font-semibold "+(priorityStyles[report.priority] || "bg-slate-100 text-slate-700")}>Prioritas {report.priority}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{report.tps}</span>
            </div>
            <p className="mt-2 text-[10px] text-slate-400">{report.reporter} · {report.region}</p>
            <p className="mt-3 text-[10px] text-amber-800">Data demonstrasi, bukan laporan resmi.</p>
          </article>
        )) : <EmptyState title="Laporan tidak ditemukan" detail="Coba kata kunci lain." />}
      </div>
    </div>
  );
}

function DocumentsView({ documents, search, onSearch, onAdd, onDownload }: { documents: (DemoDocument & { file?: File })[]; search: string; onSearch: (value: string) => void; onAdd: () => void; onDownload: (document: DemoDocument & { file?: File }) => void }) {
  return <div className="space-y-5"><PageIntro eyebrow="Repositori" title="Dokumen" description="Kelola file contoh dan file lokal yang dipilih selama sesi ini." action={<button type="button" onClick={onAdd} className="rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white">+ Tambah Dokumen</button>} /><div className="border-y border-slate-200 bg-white p-4"><input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari dokumen" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm sm:max-w-md" /></div><section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">{documents.length ? <ul className="divide-y divide-slate-100">{documents.map((document) => <li key={document.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"><div><h3 className="font-semibold text-slate-800">{document.title}</h3><p className="mt-1 text-xs text-slate-500">{document.category} · {document.date} · {document.fileName}</p><p className="mt-1 text-sm text-slate-600">{document.description}</p></div><button type="button" onClick={() => onDownload(document)} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">Unduh demo</button></li>)}</ul> : <EmptyState title="Dokumen tidak ditemukan" detail="Cari ulang atau tambahkan file lokal untuk demonstrasi." />}</section></div>;
}

function AssistantView({
  messages,
  input,
  loading,
  onInput,
  onSubmit,
}: {
  messages: { role: "user" | "assistant"; text: string }[];
  input: string;
  loading: boolean;
  onInput: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageIntro
        eyebrow="Asisten Organisasi"
        title="AI Assistant"
        description="Asisten BSNPG ONE untuk membantu analisis ringkasan data organisasi dan pertanyaan operasional."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="min-h-72 space-y-3" aria-live="polite">
          {messages.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f4c542]/25 text-xl text-[#101c35]">✦</div>
              <h2 className="font-semibold text-[#101c35]">Apa yang ingin Anda ketahui?</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Tanyakan tentang personel, struktur organisasi, kegiatan, laporan, dokumen, atau kebutuhan operasional BSNPG.
              </p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "ml-auto bg-[#101c35] text-white" : "bg-slate-100 text-slate-700"}`}
              >
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                  {message.role === "user" ? "Anda" : "BSNPG AI"}
                </p>
                {message.text}
              </div>
            ))
          )}
          {loading && (
            <div className="max-w-[85%] rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">BSNPG AI</p>
              Sedang menyusun jawaban…
            </div>
          )}
        </div>
        <form onSubmit={onSubmit} className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
          <input
            value={input}
            onChange={(event) => onInput(event.target.value)}
            disabled={loading}
            maxLength={3000}
            placeholder="Tulis pertanyaan untuk BSNPG AI"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading ? "Memproses…" : "Kirim"}
          </button>
        </form>
        <p className="mt-3 text-xs text-slate-500">
          Provider generatif: OpenRouter Free Models Router setelah OPENROUTER_API_KEY dikonfigurasi di Railway. Sebelum itu, asisten tetap dapat memberi ringkasan data Supabase sesuai hak akses akun (RLS). Identitas personel tidak dikirim ke model. Jangan masukkan informasi rahasia ke dalam percakapan.
        </p>
      </div>
    </div>
  );
}

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold text-slate-500 sm:text-sm">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#10213d] sm:text-3xl">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-5 text-slate-500">{description}</p>
      </div>
      {action && <div className="ml-auto shrink-0">{action}</div>}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"><p className="text-[11px] leading-snug text-slate-500 sm:text-xs">{label}</p><p className="mt-1.5 text-2xl font-bold tabular-nums text-[#101c35] sm:text-3xl">{value}</p></div>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center"><h2 className="font-semibold text-slate-800">{title}</h2><p className="mt-2 text-sm text-slate-500">{detail}</p></div>;
}

function ActivityForm({ onClose, onSubmit }: { onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <Modal title="Kegiatan Baru (Demo)" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField label="Nama kegiatan" name="title" required />
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Kategori *</span>
          <select name="category" required defaultValue="" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
            <option value="" disabled>Pilih kategori kegiatan</option>
            {activityCategories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <TextField label="Tanggal" name="date" type="date" />
        <TextField label="Lokasi" name="location" />
        <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Ringkasan</span><textarea name="summary" rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/></label>
        <ModalActions onClose={onClose} submitLabel="Tambah kegiatan" />
      </form>
    </Modal>
  );
}

function DocumentForm({ onClose, onSubmit }: { onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <Modal title="Tambah Dokumen Demo" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField label="Nama dokumen" name="title" required />
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Kategori *</span>
          <select name="category" required defaultValue="" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
            <option value="" disabled>Pilih kategori dokumen</option>
            {documentCategories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <TextField label="Deskripsi" name="description" />
        <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">File (disimpan di memori browser saja)</span><input name="file" type="file" className="w-full rounded-lg border border-slate-200 p-2 text-sm"/></label>
        <ModalActions onClose={onClose} submitLabel="Tambah demo" />
      </form>
    </Modal>
  );
}

function TextField({ label, name, type = "text", required = false }: { label: string; name: string; type?: string; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">{label}{required && " *"}</span><input name={name} type={type} required={required} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/></label>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"><section role="dialog" aria-modal="true" className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold text-[#101c35]">{title}</h2><button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button></div>{children}</section></div>;
}

function ModalActions({ onClose, submitLabel }: { onClose: () => void; submitLabel: string }) {
  return <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm">Batal</button><button type="submit" className="rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white">{submitLabel}</button></div>;
}