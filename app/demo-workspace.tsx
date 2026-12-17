"use client";

import { useEffect, useState, type FormEvent } from "react";
import { demoSeedVersion } from "@/lib/demo-dataset";
import { organizationBureaus } from "@/lib/organization-structure";
import { useDemoCollection } from "@/lib/use-demo-collection";
import { InputField, InputFlowModal, InputReview, InputSelect, InputTextarea, type InputFlowStep } from "@/app/input-flow";
import {
  demoActivities,
  demoDocuments,
  demoReports,
  type DemoActivity,
  type DemoDocument,
  type DemoReport,
} from "@/lib/prototype-data";
import { activityCategories, reportCategories, documentCategories, priorityStyles } from "@/lib/master-data";
import { Button, EmptyState as SharedEmptyState, MetricCard, PageHeader, SectionCard, StatusBadge } from "@/components/ui";

export type DemoModule = "kegiatan" | "laporan" | "dokumen" | "ai-assistant";

type WorkflowHistoryItem = {
  id: string; module: "Kegiatan" | "Laporan" | "Dokumen"; recordId: string; recordTitle: string;
  action: string; detail: string; changedAt: string;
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

export function DemoWorkspace({ module }: { module: DemoModule }) {
  const [activities, setActivities] = useDemoCollection<DemoActivity>("bsnpg-one-demo-activities-" + demoSeedVersion, demoActivities);
  const [reports, setReports] = useDemoCollection<DemoReport>("bsnpg-one-demo-reports-" + demoSeedVersion, demoReports);
  const [documents, setDocuments] = useDemoCollection<DemoDocument>("bsnpg-one-demo-documents-" + demoSeedVersion, demoDocuments);
  const [workflowHistory, setWorkflowHistory] = useDemoCollection<WorkflowHistoryItem>("bsnpg-one-demo-workflow-history-" + demoSeedVersion, []);
  const [activitySearch, setActivitySearch] = useState("");
  const [activityStatus, setActivityStatus] = useState("");
  const [reportSearch, setReportSearch] = useState("");
  const [documentSearch, setDocumentSearch] = useState("");
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [showDocumentForm, setShowDocumentForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityCategory, setActivityCategory] = useState("");
  const [activityDate, setActivityDate] = useState("");
  const [activityLocation, setActivityLocation] = useState("");
  const [activitySummary, setActivitySummary] = useState("");
  const [activityOwnerUnit, setActivityOwnerUnit] = useState<string>(organizationBureaus[0]?.name ?? "");
  const [activityResponsible, setActivityResponsible] = useState("");
  const [reportTitle, setReportTitle] = useState("");
  const [reportCategory, setReportCategory] = useState("");
  const [reportPriority, setReportPriority] = useState("Sedang");
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [reportReporter, setReportReporter] = useState("");
  const [reportRegion, setReportRegion] = useState("");
  const [reportTps, setReportTps] = useState("");
  const [reportSummary, setReportSummary] = useState("");
  const [reportRelatedActivity, setReportRelatedActivity] = useState("");
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentCategory, setDocumentCategory] = useState("");
  const [documentDescription, setDocumentDescription] = useState("");
  const [documentFileName, setDocumentFileName] = useState("");
  const [documentVersion, setDocumentVersion] = useState("1.0");
  const [documentClassification, setDocumentClassification] = useState<"Internal" | "Terbatas" | "Publik">("Internal");
  const [documentOwnerUnit, setDocumentOwnerUnit] = useState<string>(organizationBureaus[0]?.name ?? "");
  const [documentRelatedActivity, setDocumentRelatedActivity] = useState("");
  const [documentRelatedReport, setDocumentRelatedReport] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("buat") !== "1") return;

      if (module === "kegiatan") {
        setActivityTitle("");
        setActivityCategory("");
        setActivityDate("");
        setActivityLocation("");
        setActivitySummary("");
        setActivityOwnerUnit(organizationBureaus[0]?.name ?? "");
        setActivityResponsible("");
        setShowActivityForm(true);
        setNotice("");
      } else if (module === "laporan") {
        setReportTitle("");
        setReportCategory("");
        setReportPriority("Sedang");
        setReportDate(new Date().toISOString().slice(0, 10));
        setReportReporter("");
        setReportRegion("");
        setReportTps("");
        setReportSummary("");
        setReportRelatedActivity("");
        setShowReportForm(true);
        setNotice("");
      } else if (module === "dokumen") {
        setDocumentTitle("");
        setDocumentCategory("");
        setDocumentDescription("");
        setDocumentFileName("");
        setDocumentVersion("1.0"); setDocumentClassification("Internal"); setDocumentOwnerUnit(organizationBureaus[0]?.name ?? "");
        setDocumentRelatedActivity(""); setDocumentRelatedReport("");
        setShowDocumentForm(true);
        setNotice("");
      }

      params.delete("buat");
      const query = params.toString();
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + (query ? "?" + query : "") + window.location.hash
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, [module]);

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


  function recordWorkflowEvent(module: WorkflowHistoryItem["module"], recordId: string, recordTitle: string, action: string, detail: string) {
    setWorkflowHistory((current) => [{ id: "DEMO-HIS-" + crypto.randomUUID(), module, recordId, recordTitle, action, detail, changedAt: new Date().toISOString() }, ...current].slice(0, 100));
  }

  function resetActivityForm() {
    setActivityTitle(""); setActivityCategory(""); setActivityDate(""); setActivityLocation(""); setActivitySummary("");
    setActivityOwnerUnit(organizationBureaus[0]?.name ?? ""); setActivityResponsible("");
  }

  function changeActivityStatus(recordId: string, status: DemoActivity["status"]) {
    const current = activities.find((item) => item.id === recordId);
    if (!current || current.status === status) return;
    setActivities((items) => items.map((item) => item.id === recordId ? { ...item, status } : item));
    recordWorkflowEvent("Kegiatan", current.id, current.title, "Status diperbarui", current.status + " → " + status);
  }

  function createActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item: DemoActivity = {
      id: `DEMO-AKT-${crypto.randomUUID()}`,
      title: activityTitle.trim(), category: activityCategory, date: activityDate,
      location: activityLocation.trim() || "Belum ditentukan",
      status: "Direncanakan", summary: activitySummary.trim() || "Belum ada ringkasan.",
      ownerUnit: activityOwnerUnit || "Belum ditetapkan", responsible: activityResponsible.trim() || "Belum ditetapkan",
    };
    setActivities((current) => [item, ...current]);
    recordWorkflowEvent("Kegiatan", item.id, item.title, "Kegiatan dibuat", item.ownerUnit + " · " + item.responsible);
    setShowActivityForm(false); resetActivityForm();
    setNotice("Kegiatan simulasi berhasil dibuat. Data tersimpan lokal pada browser ini.");
  }

  function createReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item: DemoReport = {
      id: `DEMO-LAP-${crypto.randomUUID()}`, title: reportTitle.trim(), category: reportCategory,
      date: reportDate, status: "Diterima", summary: reportSummary.trim(), priority: reportPriority,
      reporter: reportReporter.trim(), region: reportRegion, tps: reportTps.trim() || "Belum ditentukan",
      relatedActivityId: reportRelatedActivity ? reportRelatedActivity.split(" · ")[0] : null,
    };
    setReports((current) => [item, ...current]);
    recordWorkflowEvent("Laporan", item.id, item.title, "Laporan diterima", item.relatedActivityId ? "Terkait kegiatan " + item.relatedActivityId : "Tidak ditautkan ke kegiatan.");
    setShowReportForm(false);
    setNotice("Laporan simulasi berhasil dibuat dan masuk ke daftar laporan.");
    setReportTitle(""); setReportCategory(""); setReportPriority("Sedang"); setReportDate(new Date().toISOString().slice(0, 10));
    setReportReporter(""); setReportRegion(""); setReportTps(""); setReportSummary(""); setReportRelatedActivity("");
  }

  function createDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = documentTitle.trim();
    const item: DemoDocument = {
      id: `DEMO-DOC-${crypto.randomUUID()}`, title, category: documentCategory,
      date: new Date().toISOString().slice(0, 10),
      description: documentDescription.trim() || "Belum ada deskripsi.",
      fileName: documentFileName || `${title.replace(/\\s+/g, "-")}-DEMO.txt`,
      version: documentVersion.trim() || "1.0", classification: documentClassification,
      ownerUnit: documentOwnerUnit || "Belum ditetapkan",
      relatedActivityId: documentRelatedActivity ? documentRelatedActivity.split(" · ")[0] : null,
      relatedReportId: documentRelatedReport ? documentRelatedReport.split(" · ")[0] : null,
    };
    setDocuments((current) => [item, ...current]);
    recordWorkflowEvent("Dokumen", item.id, item.title, "Metadata dokumen dibuat", "Versi " + item.version + " · " + item.classification + " · " + item.ownerUnit);
    setShowDocumentForm(false);
    setNotice("Metadata dokumen demo berhasil ditambahkan. Konten file tidak diunggah atau disimpan.");
    setDocumentTitle(""); setDocumentCategory(""); setDocumentDescription(""); setDocumentFileName("");
    setDocumentVersion("1.0"); setDocumentClassification("Internal"); setDocumentOwnerUnit(organizationBureaus[0]?.name ?? "");
    setDocumentRelatedActivity(""); setDocumentRelatedReport("");
  }

  function exportDocumentMetadata() {
    downloadText("DEMO-dokumen-metadata.json", JSON.stringify({ exportedAt: new Date().toISOString(), note: "Metadata simulasi saja; konten dokumen tidak tersedia.", documents }, null, 2), "application/json;charset=utf-8");
    recordWorkflowEvent("Dokumen", "—", "Register dokumen demo", "Metadata diekspor", documents.length + " record metadata");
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

  const activitySteps: InputFlowStep[] = [
    { label: "Kegiatan", title: "Identitas kegiatan", description: "Tentukan nama kegiatan dan kategori agar mudah ditemukan kembali.", content: <div className="input-flow-grid">
      <InputField label="Nama kegiatan" value={activityTitle} onChange={setActivityTitle} required placeholder="Contoh: Rapat koordinasi wilayah"/>
      <InputSelect label="Kategori" value={activityCategory} onChange={setActivityCategory} options={[...activityCategories]} required/>
    </div> },
    { label: "Pelaksanaan", title: "Jadwal dan ringkasan", description: "Jadwal dan lokasi boleh dilengkapi sekarang atau diperbarui kemudian.", content: <div className="space-y-4">
      <div className="input-flow-grid"><InputField label="Tanggal" value={activityDate} onChange={setActivityDate} type="date"/><InputField label="Lokasi" value={activityLocation} onChange={setActivityLocation} placeholder="Lokasi atau wilayah"/></div>
      <div className="input-flow-grid"><InputSelect label="Unit pemilik" value={activityOwnerUnit} onChange={setActivityOwnerUnit} options={organizationBureaus.map((bureau) => bureau.name)} required/><InputField label="Penanggung jawab" value={activityResponsible} onChange={setActivityResponsible} placeholder="Nama penanggung jawab / koordinator"/></div>
      <InputTextarea label="Ringkasan / tujuan" value={activitySummary} onChange={setActivitySummary} placeholder="Apa tujuan kegiatan dan hasil yang diharapkan?"/>
    </div> },
    { label: "Periksa", title: "Periksa kegiatan", description: "Setelah disimpan, kegiatan masuk ke daftar dengan status awal Direncanakan.", content: <InputReview rows={[
      ["Nama kegiatan", activityTitle], ["Kategori", activityCategory], ["Tanggal", activityDate || "Belum ditentukan"],
      ["Lokasi", activityLocation || "Belum ditentukan"], ["Unit pemilik", activityOwnerUnit], ["Penanggung jawab", activityResponsible || "Belum ditetapkan"], ["Ringkasan", activitySummary || "Belum ada ringkasan"], ["Status awal", "Direncanakan"],
    ]}/> },
  ];

  const reportSteps: InputFlowStep[] = [
    { label: "Laporan", title: "Identitas laporan", description: "Beri judul dan klasifikasi awal agar laporan mudah disaring dan ditindaklanjuti.", content: <div className="input-flow-grid">
      <InputField label="Judul laporan" value={reportTitle} onChange={setReportTitle} required placeholder="Ringkasan kendala atau kejadian"/>
      <InputSelect label="Kategori" value={reportCategory} onChange={setReportCategory} options={[...reportCategories]} required/>
      <InputSelect label="Prioritas" value={reportPriority} onChange={setReportPriority} options={["Rendah","Sedang","Tinggi","Mendesak"]}/>
      <InputField label="Tanggal laporan" value={reportDate} onChange={setReportDate} type="date" required/>
    </div> },
    { label: "Konteks", title: "Pelapor dan lokasi", description: "Lengkapi konteks agar petugas penerima memahami asal laporan.", content: <div className="space-y-4">
      <div className="input-flow-grid"><InputField label="Nama pelapor" value={reportReporter} onChange={setReportReporter} required placeholder="Nama contoh"/><InputSelect label="Wilayah" value={reportRegion} onChange={setReportRegion} options={["Jakarta Pusat","Jakarta Utara","Jakarta Barat","Jakarta Selatan","Jakarta Timur","Kepulauan Seribu"]} required/></div>
      <InputField label="Nomor / ID TPS" value={reportTps} onChange={setReportTps} placeholder="Opsional bila tidak terkait TPS"/>
      <InputSelect label="Kegiatan terkait (opsional)" value={reportRelatedActivity} onChange={setReportRelatedActivity} options={activities.map((item) => item.id + " · " + item.title)} placeholder="Tidak ditautkan ke kegiatan"/>
      <InputTextarea label="Uraian laporan" value={reportSummary} onChange={setReportSummary} required minLength={8} placeholder="Tuliskan fakta yang diamati, keterangan pelapor, waktu, dan tindak lanjut yang dibutuhkan." help="Pisahkan fakta yang diamati dari dugaan. Minimal 8 karakter."/>
    </div> },
    { label: "Periksa", title: "Periksa laporan", description: "Laporan simulasi akan masuk dengan status awal Diterima.", content: <InputReview rows={[
      ["Judul", reportTitle], ["Kategori", reportCategory], ["Prioritas", reportPriority], ["Tanggal", reportDate],
      ["Pelapor", reportReporter], ["Wilayah", reportRegion], ["TPS", reportTps || "Tidak dicantumkan"], ["Kegiatan terkait", reportRelatedActivity || "Tidak ditautkan"], ["Uraian", reportSummary], ["Status awal", "Diterima"],
    ]}/> },
  ];

  const documentSteps: InputFlowStep[] = [
    { label: "Dokumen", title: "Identitas dokumen", description: "Beri nama dan kategori yang menggambarkan isi dokumen.", content: <div className="input-flow-grid">
      <InputField label="Nama dokumen" value={documentTitle} onChange={setDocumentTitle} required placeholder="Contoh: Pedoman Administrasi Kegiatan"/>
      <InputSelect label="Kategori" value={documentCategory} onChange={setDocumentCategory} options={[...documentCategories]} required/>
    </div> },
    { label: "Lampiran", title: "Deskripsi dan referensi file", description: "Pada mode simulasi, hanya nama file yang dicatat. Konten file tidak diunggah.", content: <div className="space-y-4">
      <div className="input-flow-grid">
        <InputField label="Versi dokumen" value={documentVersion} onChange={setDocumentVersion} placeholder="1.0" required/>
        <InputSelect label="Klasifikasi" value={documentClassification} onChange={(value) => setDocumentClassification(value as "Internal" | "Terbatas" | "Publik")} options={["Internal","Terbatas","Publik"]} required/>
        <InputSelect label="Unit pemilik" value={documentOwnerUnit} onChange={setDocumentOwnerUnit} options={organizationBureaus.map((bureau) => bureau.name)} required/>
        <InputSelect label="Kegiatan terkait (opsional)" value={documentRelatedActivity} onChange={setDocumentRelatedActivity} options={activities.map((item) => item.id + " · " + item.title)} placeholder="Tidak ditautkan ke kegiatan"/>
        <InputSelect label="Laporan terkait (opsional)" value={documentRelatedReport} onChange={setDocumentRelatedReport} options={reports.map((item) => item.id + " · " + item.title)} placeholder="Tidak ditautkan ke laporan"/>
      </div>
      <InputTextarea label="Deskripsi" value={documentDescription} onChange={setDocumentDescription} placeholder="Ringkasan isi dan kegunaan dokumen."/>
      <label className="input-flow-field"><span>Nama file referensi (opsional)</span><input type="file" onChange={(event) => setDocumentFileName(event.target.files?.[0]?.name ?? "")}/><small>{documentFileName ? "Nama file: " + documentFileName : "Hanya nama file yang dicatat pada demo; konten tidak diunggah."}</small></label>
    </div> },
    { label: "Periksa", title: "Periksa dokumen", description: "Periksa metadata sebelum ditambahkan ke repositori simulasi.", content: <InputReview rows={[
      ["Nama dokumen", documentTitle], ["Kategori", documentCategory], ["Versi", documentVersion], ["Klasifikasi", documentClassification],
      ["Unit pemilik", documentOwnerUnit], ["Kegiatan terkait", documentRelatedActivity || "Tidak ditautkan"], ["Laporan terkait", documentRelatedReport || "Tidak ditautkan"],
      ["Deskripsi", documentDescription || "Belum ada deskripsi"], ["File referensi", documentFileName || "Belum ada file"], ["Tanggal input", new Date().toLocaleDateString("id-ID")],
    ]}/> },
  ];

  return (
    <div className="space-y-5">
      {module !== "ai-assistant" && <DemoBanner />}
      {notice && <div role="status" className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-sm text-[#166534]">{notice}</div>}
      {module === "kegiatan" && (
        <ActivitiesView
          activities={filteredActivities}
          allActivities={activities}
          search={activitySearch}
          status={activityStatus}
          onSearch={setActivitySearch}
          onStatus={setActivityStatus}
          onCreate={() => { setActivityTitle(""); setActivityCategory(""); setActivityDate(""); setActivityLocation(""); setActivitySummary(""); setActivityOwnerUnit(organizationBureaus[0]?.name ?? ""); setActivityResponsible(""); setShowActivityForm(true); setNotice(""); }}
          onStart={(id) => changeActivityStatus(id, "Berlangsung")}
          onComplete={(id) => changeActivityStatus(id, "Selesai")}
          onDelete={(id) => { const item = activities.find((activity) => activity.id === id); if (item && window.confirm("Hapus kegiatan demo ini?")) { recordWorkflowEvent("Kegiatan", item.id, item.title, "Kegiatan dihapus", "Record dihapus dari daftar simulasi."); setActivities((current) => current.filter((activity) => activity.id !== id)); } }}
        />
      )}
      {module === "laporan" && <ReportsView reports={filteredReports} activities={activities} search={reportSearch} onSearch={setReportSearch} onAdd={() => { setReportTitle(""); setReportCategory(""); setReportPriority("Sedang"); setReportDate(new Date().toISOString().slice(0, 10)); setReportReporter(""); setReportRegion(""); setReportTps(""); setReportSummary(""); setReportRelatedActivity(""); setShowReportForm(true); setNotice(""); }} onExport={exportReports} onStatus={(id, status) => { const current = reports.find((report) => report.id === id); if (!current || current.status === status) return; setReports((items) => items.map((report) => report.id === id ? { ...report, status } : report)); recordWorkflowEvent("Laporan", current.id, current.title, "Status diperbarui", current.status + " → " + status); }} />}
      {module === "dokumen" && <DocumentsView documents={filteredDocuments} activities={activities} reports={reports} search={documentSearch} onSearch={setDocumentSearch} onAdd={() => { setDocumentTitle(""); setDocumentCategory(""); setDocumentDescription(""); setDocumentFileName(""); setDocumentVersion("1.0"); setDocumentClassification("Internal"); setDocumentOwnerUnit(organizationBureaus[0]?.name ?? ""); setDocumentRelatedActivity(""); setDocumentRelatedReport(""); setShowDocumentForm(true); setNotice(""); }} onExportMetadata={exportDocumentMetadata} />}
      {module === "ai-assistant" && <AssistantView messages={chatMessages} input={chatInput} loading={chatLoading} onInput={setChatInput} onSubmit={replyToAssistant} />}
      {module !== "ai-assistant" && <WorkflowHistoryPanel items={workflowHistory} />}
      {showActivityForm && <InputFlowModal title="Tambah kegiatan" description="Isi tahap utama, pelaksanaan, lalu periksa sebelum menyimpan." steps={activitySteps} onClose={() => setShowActivityForm(false)} onSubmit={createActivity} submitLabel="Simpan kegiatan demo"/>}
      {showReportForm && <InputFlowModal title="Buat laporan" description="Klasifikasikan laporan, lengkapi konteks, lalu periksa sebelum dikirim." steps={reportSteps} onClose={() => setShowReportForm(false)} onSubmit={createReport} submitLabel="Simpan laporan demo"/>}
      {showDocumentForm && <InputFlowModal title="Tambah dokumen" description="Lengkapi metadata dan referensi file untuk repositori simulasi." steps={documentSteps} onClose={() => setShowDocumentForm(false)} onSubmit={createDocument} submitLabel="Simpan dokumen demo"/>}
    </div>
  );
}

function WorkflowHistoryPanel({ items }: { items: WorkflowHistoryItem[] }) {
  return (
    <SectionCard className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-sm font-bold text-[#17243A]">Riwayat lintas modul</h2><p className="mt-1 text-[11px] text-[#8995A6]">Perubahan kegiatan, laporan, dan metadata dokumen pada browser demo ini.</p></div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold text-amber-900">SIMULASI · LOKAL</span>
      </div>
      {items.length ? <ol className="mt-4 space-y-3">
        {items.slice(0, 8).map((item) => (
          <li key={item.id} className="flex gap-3 border-l-2 border-amber-300 pl-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-wide text-[#8A6B1D]">{item.module}</span><span className="text-xs font-semibold text-[#17243A]">{item.action}</span></div>
              <p className="mt-0.5 break-words text-xs text-slate-700">{item.recordTitle}</p>
              <p className="mt-0.5 break-words text-[10px] leading-5 text-slate-500">{item.detail}</p>
              <p className="mt-1 text-[10px] text-[#8995A6]">{new Date(item.changedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</p>
            </div>
          </li>
        ))}
      </ol> : <p className="mt-4 rounded-lg border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-500">Belum ada perubahan pada sesi demo.</p>}
    </SectionCard>
  );
}

function ActivitiesView({
  activities,
  allActivities,
  search,
  status,
  onSearch,
  onStatus,
  onCreate,
  onStart,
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
  onStart: (id: string) => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const plannedCount = allActivities.filter((item) => item.status === "Direncanakan").length;
  const completedCount = allActivities.filter((item) => item.status === "Selesai").length;

  return (
    <div className="space-y-5">
      <PageIntro
        eyebrow="OPERASIONAL · PROGRAM"
        title="Manajemen Kegiatan"
        description="Rencanakan dan pantau aktivitas organisasi."
        action={<Button onClick={onCreate}>＋ Kegiatan baru</Button>}
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Metric label="Total kegiatan demo" value={allActivities.length} />
        <Metric label="Direncanakan" value={plannedCount} />
        <Metric label="Selesai" value={completedCount} />
      </div>
      <SectionCard className="p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Cari kegiatan…"
            className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-sm text-[#17243A] outline-none placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]"
          />
          <select
            value={status}
            onChange={(event) => onStatus(event.target.value)}
            className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3 py-2.5 text-sm text-[#17243A] outline-none focus:border-[#B8912B]"
          >
            <option value="">Semua status</option>
            <option>Direncanakan</option>
            <option>Berlangsung</option>
            <option>Selesai</option>
          </select>
        </div>
      </SectionCard>
      <SectionCard>
        {activities.length === 0 ? (
          <div className="p-4 sm:p-6">
            <EmptyState title="Tidak ada kegiatan" detail="Ubah pencarian/status atau tambahkan kegiatan demo." />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-[.12em] text-[#617086]">
                  <tr>
                    <th className="px-5 py-3">Kegiatan</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Lokasi</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF]">
                  {activities.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#17243A]">{item.title}</p>
                        <p className="mt-0.5 max-w-sm truncate text-xs text-[#8995A6]">{item.summary}</p>
                        <p className="mt-1 text-[10px] text-[#8A6B1D]">{item.ownerUnit || "Unit belum ditetapkan"} · {item.responsible || "Penanggung jawab belum ditetapkan"}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#475569]">{item.category}</td>
                      <td className="px-4 py-3.5 text-[#475569]">{item.date || "Belum ditentukan"}</td>
                      <td className="px-4 py-3.5 text-[#475569]">{item.location}</td>
                      <td className="px-4 py-3.5"><StatusBadge status={item.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          {item.status === "Direncanakan" && <Button size="sm" variant="secondary" onClick={() => onStart(item.id)}>Mulai kegiatan</Button>}
                          {item.status === "Berlangsung" && <Button size="sm" variant="secondary" onClick={() => onComplete(item.id)}>Tandai selesai</Button>}
                          <Button size="sm" variant="danger" onClick={() => onDelete(item.id)}>Hapus</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 p-3 md:hidden">
              {activities.map((item) => (
                <article key={item.id} className="rounded-xl border border-[#E3E8EF] p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#17243A]">{item.title}</p>
                      <p className="mt-1 text-xs text-[#8995A6]">{item.category} · {item.date || "Tanggal belum ditentukan"}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#617086]">{item.summary}</p>
                  <p className="mt-2 text-xs text-[#8995A6]">{item.location}</p>
                  <p className="mt-1 text-[10px] text-[#8A6B1D]">{item.ownerUnit || "Unit belum ditetapkan"} · {item.responsible || "Penanggung jawab belum ditetapkan"}</p>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E3E8EF] pt-3">
                    {item.status === "Direncanakan" && <Button size="sm" variant="secondary" onClick={() => onStart(item.id)}>Mulai kegiatan</Button>}
                          {item.status === "Berlangsung" && <Button size="sm" variant="secondary" onClick={() => onComplete(item.id)}>Tandai selesai</Button>}
                    <Button size="sm" variant="danger" onClick={() => onDelete(item.id)}>Hapus</Button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </SectionCard>
      <p className="text-[11px] text-[#8995A6]">Data simulasi lokal. Perubahan tidak dikirim ke database organisasi.</p>
    </div>
  );
}

function ReportsView({
  reports, activities, search, onSearch, onAdd, onExport, onStatus,
}: {
  reports: DemoReport[]; activities: DemoActivity[]; search: string; onSearch: (value: string) => void;
  onAdd: () => void; onExport: () => void; onStatus: (id: string, status: DemoReport["status"]) => void;
}) {
  const openCount = reports.filter((report) => report.status !== "Selesai").length;
  const completedCount = reports.filter((report) => report.status === "Selesai").length;
  const activityNames = new Map(activities.map((activity) => [activity.id, activity.title]));
  return (
    <div className="space-y-5">
      <PageIntro eyebrow="OPERASIONAL · PEMANTAUAN" title="Pusat Laporan" description="Register laporan, keterkaitan kegiatan, klasifikasi prioritas, dan tindak lanjut."
        action={<div className="flex flex-wrap gap-2"><Button onClick={onAdd}>＋ Laporan baru</Button><Button variant="secondary" onClick={onExport}>⇩ Ekspor CSV</Button></div>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Metric label="Total laporan demo" value={reports.length} /><Metric label="Belum selesai" value={openCount} /><Metric label="Selesai" value={completedCount} />
      </div>
      <SectionCard className="p-3 sm:p-4">
        <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari laporan…"
          className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-sm text-[#17243A] outline-none placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]" />
      </SectionCard>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {reports.length ? reports.map((report) => (
          <SectionCard key={report.id} className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#8A6B1D]">{report.category} · {report.date}</p><h3 className="mt-1.5 break-words font-bold text-[#17243A]">{report.title}</h3></div>
              <StatusBadge status={report.status} />
            </div>
            <p className="mt-3 text-sm leading-6 text-[#475569]">{report.summary}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
              <span className={"rounded-full px-2.5 py-1 font-semibold " + (priorityStyles[report.priority] || "bg-slate-100 text-slate-700")}>Prioritas {report.priority}</span>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[#475569]">{report.tps}</span>
            </div>
            <p className="mt-2 text-[10px] text-[#8995A6]">{report.reporter} · {report.region}</p>
            <p className="mt-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[10px] text-slate-600">
              Kegiatan terkait: {report.relatedActivityId ? activityNames.get(report.relatedActivityId) || report.relatedActivityId : "Tidak ditautkan"}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-3">
              <p className="text-[10px] text-amber-800">SIMULASI · Keterangan pelapor belum otomatis menjadi fakta terverifikasi.</p>
              <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">Status
                <select value={report.status} onChange={(event) => onStatus(report.id, event.target.value as DemoReport["status"])} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px]">
                  {["Diterima","Ditinjau","Perlu informasi","Ditindaklanjuti","Selesai"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
            </div>
          </SectionCard>
        )) : <div className="xl:col-span-2"><EmptyState title="Laporan tidak ditemukan" detail="Coba kata kunci lain." /></div>}
      </div>
    </div>
  );
}

function DocumentsView({
  documents, activities, reports, search, onSearch, onAdd, onExportMetadata,
}: {
  documents: DemoDocument[]; activities: DemoActivity[]; reports: DemoReport[]; search: string;
  onSearch: (value: string) => void; onAdd: () => void; onExportMetadata: () => void;
}) {
  const activityNames = new Map(activities.map((activity) => [activity.id, activity.title]));
  const reportNames = new Map(reports.map((report) => [report.id, report.title]));
  return (
    <div className="space-y-5">
      <PageIntro eyebrow="ADMINISTRASI · REPOSITORI" title="Dokumen" description="Register dokumen dengan pemilik, klasifikasi, versi, dan keterkaitan ke record operasional."
        action={<div className="flex flex-wrap gap-2"><Button onClick={onAdd}>＋ Tambah dokumen</Button><Button variant="secondary" onClick={onExportMetadata}>⇩ Ekspor metadata</Button></div>} />
      <SectionCard className="p-3 sm:p-4">
        <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari dokumen…"
          className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-sm text-[#17243A] outline-none placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]" />
      </SectionCard>
      <SectionCard>
        {documents.length ? (
          <ul className="divide-y divide-[#E3E8EF]">
            {documents.map((document) => (
              <li key={document.id} className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-[#17243A]">{document.title}</h3>
                  <p className="mt-1 text-xs text-[#617086]">{document.category} · {document.date} · {document.fileName}</p>
                  <p className="mt-1 text-sm text-[#475569]">{document.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-600">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1">Versi {document.version || "1.0"}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1">{document.classification || "Internal"}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1">{document.ownerUnit || "Unit belum ditetapkan"}</span>
                  </div>
                  <p className="mt-2 text-[10px] text-[#8995A6]">Terkait: {[
                    document.relatedActivityId ? "Kegiatan " + (activityNames.get(document.relatedActivityId) || document.relatedActivityId) : "",
                    document.relatedReportId ? "Laporan " + (reportNames.get(document.relatedReportId) || document.relatedReportId) : "",
                  ].filter(Boolean).join(" · ") || "Belum ditautkan"}</p>
                </div>
                <span className="shrink-0 self-start rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-900 sm:self-center">Metadata saja · file tidak diunggah</span>
              </li>
            ))}
          </ul>
        ) : <div className="p-4 sm:p-6"><EmptyState title="Dokumen tidak ditemukan" detail="Cari ulang atau tambahkan metadata dokumen demo." /></div>}
      </SectionCard>
      <p className="text-[11px] text-[#8995A6]">Mode simulasi hanya menyimpan metadata dan nama file. Ekspor menghasilkan JSON metadata, bukan konten dokumen sumber.</p>
    </div>
  );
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
  return <PageHeader eyebrow={eyebrow} title={title} description={description} actions={action}/>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <MetricCard label={label} value={value} tone="navy" />;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <SharedEmptyState title={title} description={detail} />;
}
