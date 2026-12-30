"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type PhaseId = "prep" | "voting" | "counting" | "results";
type View = "home" | "stages" | PhaseId | "report" | "guide" | "help";
type ChecklistTask = { id: string; text: string; hint?: string };
type PhaseConfig = {
  id: PhaseId;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  symbol: string;
  tasks: ChecklistTask[];
};

type FieldReport = {
  id: string;
  phase: string;
  category: string;
  description: string;
  reportedToKpps: string;
  createdAt: string;
};

type CandidateVote = { id: string; candidate: string; votes: string };
type CountingDraft = {
  partyVotes: string;
  validVotes: string;
  invalidVotes: string;
  candidateVotes: CandidateVote[];
};

type LocalProgress = {
  checks: Record<string, boolean>;
  reports: FieldReport[];
  counting: CountingDraft;
  cHasilReceived: boolean | null;
  cHasilFileName: string;
};

const STORE_KEY = "bsnpg-one-saksi-phase-progress-v1";

const phases: PhaseConfig[] = [
  {
    id: "prep",
    number: "01",
    title: "Sebelum Pemungutan Suara",
    shortTitle: "Persiapan",
    description: "Datang, menyerahkan mandat, dan mengikuti persiapan TPS.",
    symbol: "01",
    tasks: [
      { id: "mandate-ready", text: "Surat mandat sudah dibawa", hint: "Pastikan nama dan identitas pada surat mandat sesuai." },
      { id: "arrived", text: "Sudah tiba dan melapor kepada Ketua KPPS", hint: "Sampaikan maksud kehadiran sebagai saksi peserta pemilu." },
      { id: "mandate-submitted", text: "Surat mandat sudah diserahkan kepada KPPS", hint: "Serahkan sebelum rapat pemungutan suara dimulai." },
      { id: "badge-received", text: "Tanda pengenal saksi sudah diterima", hint: "Gunakan tanda pengenal yang diberikan KPPS." },
      { id: "voter-list-copy", text: "Salinan DPT dan DPTb sudah diterima", hint: "Catat apabila dokumen belum diberikan atau ada kendala." },
      { id: "setup-observed", text: "Persiapan dan pembukaan TPS sudah disaksikan", hint: "Saksi mengamati; persiapan tetap menjadi tugas KPPS." },
    ],
  },
  {
    id: "voting",
    number: "02",
    title: "Saat Pemungutan Suara",
    shortTitle: "Pemungutan",
    description: "Saksikan jalannya pemungutan dan catat kejadian yang perlu disampaikan.",
    symbol: "02",
    tasks: [
      { id: "opening-observed", text: "Pembukaan pemungutan suara sudah disaksikan" },
      { id: "process-observed", text: "Proses pemungutan suara sudah dipantau", hint: "Amati jalannya proses tanpa mengambil alih tugas KPPS." },
      { id: "incident-recorded", text: "Kejadian penting sudah dicatat bila ada", hint: "Catat fakta, waktu, dan pihak yang diberi tahu. Hindari dugaan." },
      { id: "closing-observed", text: "Penutupan pemungutan suara sudah disaksikan" },
    ],
  },
  {
    id: "counting",
    number: "03",
    title: "Saat Penghitungan Suara",
    shortTitle: "Penghitungan",
    description: "Amati pembacaan suara, catat hasil sendiri, dan cocokkan dengan formulir KPPS.",
    symbol: "03",
    tasks: [
      { id: "counting-observed", text: "Penghitungan surat suara sudah disaksikan", hint: "Perhatikan surat suara yang dibuka dan diumumkan oleh KPPS." },
      { id: "own-count-recorded", text: "Catatan perolehan suara sendiri sudah dibuat", hint: "Masukkan angka sesuai hasil yang Anda saksikan." },
      { id: "c-hasil-compared", text: "Catatan sudah dicocokkan dengan C.HASIL", hint: "Periksa angka partai, calon, suara sah, dan tidak sah sesuai formulir yang berlaku." },
      { id: "objection-handled", text: "Keberatan sudah disampaikan bila ditemukan ketidaksesuaian", hint: "Sampaikan kepada Ketua KPPS dan ikuti pencatatan keberatan sesuai prosedur." },
      { id: "signature-status-noted", text: "Sikap terhadap penandatanganan hasil sudah dipastikan", hint: "Tanda tangani bila bersedia. Jika tidak bersedia, pastikan alasan dicatat sesuai ketentuan." },
    ],
  },
  {
    id: "results",
    number: "04",
    title: "Setelah Penghitungan Suara",
    shortTitle: "Pelaporan Hasil",
    description: "Pastikan salinan hasil diterima, didokumentasikan, dan dilaporkan kepada operator.",
    symbol: "04",
    tasks: [
      { id: "c-hasil-copy", text: "Salinan C.HASIL sudah diterima", hint: "Apabila belum diterima, sampaikan kepada Ketua KPPS dan operator." },
      { id: "copy-checked", text: "Salinan sudah dicocokkan dengan catatan sendiri" },
      { id: "documents-captured", text: "Dokumen hasil sudah didokumentasikan", hint: "Dokumentasi mengikuti ketentuan dan arahan yang berlaku." },
      { id: "final-report-sent", text: "Laporan akhir sudah disampaikan kepada operator" },
    ],
  },
];

const initialCounting: CountingDraft = {
  partyVotes: "",
  validVotes: "",
  invalidVotes: "",
  candidateVotes: [{ id: "candidate-1", candidate: "", votes: "" }],
};

const emptyProgress: LocalProgress = {
  checks: {},
  reports: [],
  counting: initialCounting,
  cHasilReceived: null,
  cHasilFileName: "",
};

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random().toString(16).slice(2);
}

function phaseProgress(phase: PhaseConfig, checks: Record<string, boolean>) {
  const completed = phase.tasks.filter((task) => checks[task.id]).length;
  return { completed, total: phase.tasks.length, percent: Math.round((completed / phase.tasks.length) * 100) };
}

export function SaksiMobileWorkspace({ email }: { email: string }) {
  const [view, setView] = useState<View>("home");
  const [progress, setProgress] = useState<LocalProgress>(emptyProgress);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState("Kejadian saat pemungutan");
  const [reportPhase, setReportPhase] = useState("Pemungutan suara");
  const [description, setDescription] = useState("");
  const [reportedToKpps, setReportedToKpps] = useState("Belum");
  const [countingNotice, setCountingNotice] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalProgress>;
        setProgress({
          checks: parsed.checks && typeof parsed.checks === "object" ? parsed.checks : {},
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
          counting: parsed.counting && typeof parsed.counting === "object"
            ? { ...initialCounting, ...parsed.counting,
                candidateVotes: Array.isArray(parsed.counting.candidateVotes) ? parsed.counting.candidateVotes : initialCounting.candidateVotes }
            : initialCounting,
          cHasilReceived: typeof parsed.cHasilReceived === "boolean" ? parsed.cHasilReceived : null,
          cHasilFileName: typeof parsed.cHasilFileName === "string" ? parsed.cHasilFileName : "",
        });
      }
    } catch (error) {
      console.warn("Kemajuan pratinjau saksi tidak dapat dibaca.", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(progress));
    } catch (error) {
      console.warn("Kemajuan pratinjau saksi tidak dapat disimpan.", error);
    }
  }, [hydrated, progress]);

  const totalTasks = phases.reduce((sum, phase) => sum + phase.tasks.length, 0);
  const completedTasks = phases.reduce(
    (sum, phase) => sum + phase.tasks.filter((task) => progress.checks[task.id]).length,
    0,
  );
  const allReports = progress.reports;
  const reportsForPhase = allReports.filter((report) => report.phase === reportPhase);
  const overallPercent = Math.round((completedTasks / totalTasks) * 100);

  function open(next: View) {
    setNotice("");
    setCountingNotice("");
    setView(next);
  }

  function toggleTask(taskId: string, checked: boolean) {
    setProgress((current) => ({
      ...current,
      checks: { ...current.checks, [taskId]: checked },
    }));
  }

  function submitIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim()) {
      setNotice("Tuliskan kejadian secara singkat dan sesuai fakta.");
      return;
    }
    const report: FieldReport = {
      id: makeId(),
      phase: reportPhase,
      category,
      description: description.trim(),
      reportedToKpps,
      createdAt: new Date().toISOString(),
    };
    setProgress((current) => ({ ...current, reports: [report, ...current.reports] }));
    setDescription("");
    setNotice("Laporan tersimpan pada pratinjau di perangkat ini. Laporan belum dikirim kepada operator.");
  }

  function saveCounting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProgress((current) => ({ ...current, checks: { ...current.checks, "own-count-recorded": true } }));
    setCountingNotice("Catatan angka disimpan pada pratinjau di perangkat ini. Angka belum dikirim atau diverifikasi operator.");
  }

  function updateCounting(field: "partyVotes" | "validVotes" | "invalidVotes", value: string) {
    setProgress((current) => ({ ...current, counting: { ...current.counting, [field]: value } }));
  }

  function updateCandidate(id: string, field: "candidate" | "votes", value: string) {
    setProgress((current) => ({
      ...current,
      counting: {
        ...current.counting,
        candidateVotes: current.counting.candidateVotes.map((row) =>
          row.id === id ? { ...row, [field]: value } : row,
        ),
      },
    }));
  }

  function addCandidate() {
    setProgress((current) => ({
      ...current,
      counting: {
        ...current.counting,
        candidateVotes: [...current.counting.candidateVotes, { id: makeId(), candidate: "", votes: "" }],
      },
    }));
  }

  function removeCandidate(id: string) {
    setProgress((current) => ({
      ...current,
      counting: {
        ...current.counting,
        candidateVotes: current.counting.candidateVotes.filter((row) => row.id !== id),
      },
    }));
  }

  function saveCHasilChoice(value: boolean) {
    setProgress((current) => ({ ...current, cHasilReceived: value }));
    setNotice(value
      ? "Status penerimaan salinan dicatat pada pratinjau. Unggah dan verifikasi dokumen belum aktif."
      : "Catatan bahwa salinan belum diterima disimpan pada pratinjau. Hubungi operator untuk tindak lanjut.");
  }

  const progressSummary = useMemo(
    () => phases.map((phase) => ({ phase, ...phaseProgress(phase, progress.checks) })),
    [progress.checks],
  );

  return (
    <div className="mx-auto w-full max-w-[560px] px-4 pb-28 pt-5 sm:px-6">
      <div className="mb-5 rounded-2xl border border-[#D7B653]/25 bg-[#D7B653]/[.08] px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.13em] text-[#E8CA78]">
          <span className="h-2 w-2 rounded-full bg-[#D7B653]" />Pratinjau antarmuka saksi
        </p>
        <p className="mt-1 text-xs leading-5 text-[#C2CFDE]">
          Checklist dan catatan saat ini tersimpan hanya pada browser perangkat ini. Belum ada data yang dikirim ke operator atau database produksi.
        </p>
      </div>

      {view === "home" && (
        <>
          <section className="mb-5">
            <p className="text-sm text-[#AFC0D4]">Selamat bertugas</p>
            <h1 className="mt-1 text-[27px] font-extrabold tracking-tight text-white">Halo, Saksi!</h1>
            <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">
              Ikuti tahapan tugas satu per satu. Centang setelah Anda menyelesaikan setiap langkah.
            </p>
          </section>

          <section className="mb-5 rounded-2xl border border-[#2B4565] bg-gradient-to-br from-[#142B47] to-[#0D1D32] p-4 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#D7B653]">Penugasan saya</p>
                <h2 className="mt-1 text-lg font-bold text-white">Informasi TPS</h2>
              </div>
              <span className="rounded-full border border-[#D7B653]/30 bg-[#D7B653]/10 px-3 py-1 text-[10px] font-bold text-[#E8CA78]">Menunggu data operator</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <InfoBox label="Wilayah tugas" value="Belum tersedia" />
              <InfoBox label="Nomor TPS" value="Belum ditetapkan" />
              <InfoBox label="Koordinator" value="Belum tersedia" />
              <InfoBox label="Mandat" value="Belum diperiksa" />
            </div>
            <p className="mt-3 text-xs leading-5 text-[#9FB0C4]">
              Informasi ini akan diisi otomatis setelah operator menetapkan penugasan dan menghubungkan akun Anda.
            </p>
          </section>

          <section className="mb-5 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
            <div className="flex items-end justify-between gap-3">
              <div><h2 className="text-sm font-bold text-white">Kemajuan tugas</h2><p className="mt-1 text-xs text-[#9FB0C4]">{completedTasks} dari {totalTasks} langkah selesai</p></div>
              <strong className="text-xl text-[#E8CA78]">{overallPercent}%</strong>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#263D59]"><div className="h-full rounded-full bg-[#D7B653] transition-all" style={{ width: overallPercent + "%" }} /></div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Tahapan tugas di TPS</h2>
              <button type="button" onClick={() => open("stages")} className="text-xs font-semibold text-[#E8CA78]">Lihat semua</button>
            </div>
            <div className="space-y-3">
              {progressSummary.map(({ phase, completed, total, percent }) => (
                <PhaseCard key={phase.id} phase={phase} completed={completed} total={total} percent={percent} onClick={() => open(phase.id)} />
              ))}
            </div>
          </section>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <QuickAction title="Laporkan Kejadian" detail="Catat hal yang perlu ditindaklanjuti" symbol="!" onClick={() => open("report")} />
            <QuickAction title="Hubungi Operator" detail="Minta bantuan penggunaan" symbol="☎" onClick={() => open("help")} />
          </div>
        </>
      )}

      {view === "stages" && (
        <section>
          <Back onClick={() => open("home")} />
          <h1 className="text-2xl font-extrabold text-white">Tahapan Tugas</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Selesaikan tahapan sesuai urutan. Anda dapat membuka kembali tahap sebelumnya kapan saja.</p>
          <div className="mt-5 space-y-3">
            {progressSummary.map(({ phase, completed, total, percent }) => (
              <PhaseCard key={phase.id} phase={phase} completed={completed} total={total} percent={percent} onClick={() => open(phase.id)} />
            ))}
          </div>
        </section>
      )}

      {phases.map((phase) => view === phase.id && (
        <section key={phase.id}>
          <Back onClick={() => open("home")} />
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D7B653]/30 bg-[#D7B653]/10 text-lg font-black text-[#E8CA78]">{phase.number}</span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#D7B653]">Tahap {phase.number}</p>
              <h1 className="mt-1 text-xl font-extrabold leading-7 text-white">{phase.title}</h1>
              <p className="mt-1 text-xs leading-5 text-[#AFC0D4]">{phase.description}</p>
            </div>
          </div>

          <div className="mb-4 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
            <div className="flex justify-between gap-2 text-xs"><span className="text-[#AFC0D4]">Kemajuan tahap</span><strong className="text-[#E8CA78]">{phaseProgress(phase, progress.checks).completed}/{phase.tasks.length} selesai</strong></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#263D59]"><div className="h-full rounded-full bg-[#D7B653]" style={{ width: phaseProgress(phase, progress.checks).percent + "%" }} /></div>
          </div>

          <div className="space-y-3">
            {phase.tasks.map((task, index) => (
              <label key={task.id} className="flex cursor-pointer gap-3 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
                <input
                  type="checkbox"
                  checked={Boolean(progress.checks[task.id])}
                  onChange={(event) => toggleTask(task.id, event.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#D7B653]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-5 text-white">{index + 1}. {task.text}</span>
                  {task.hint && <span className="mt-1 block text-xs leading-5 text-[#9FB0C4]">{task.hint}</span>}
                </span>
                {progress.checks[task.id] && <span className="text-xs font-bold text-emerald-300">Selesai</span>}
              </label>
            ))}
          </div>

          {phase.id === "counting" && (
            <form onSubmit={saveCounting} className="mt-5 rounded-2xl border border-[#D7B653]/25 bg-[#10243D] p-4">
              <h2 className="text-sm font-bold text-white">Catatan angka penghitungan</h2>
              <p className="mt-1 text-xs leading-5 text-[#AFC0D4]">Isi sesuai angka yang Anda saksikan dan catat. Kolom ini adalah catatan pribadi untuk dicocokkan dengan formulir resmi; bukan penetapan hasil.</p>
              <NumberField label="Perolehan suara partai" value={progress.counting.partyVotes} onChange={(value) => updateCounting("partyVotes", value)} />
              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[#DCE6F2]">Perolehan suara calon</span><button type="button" onClick={addCandidate} className="text-xs font-bold text-[#E8CA78]">+ Tambah calon</button></div>
                <div className="space-y-2">
                  {progress.counting.candidateVotes.map((row, index) => (
                    <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_88px_28px] items-center gap-2">
                      <input value={row.candidate} onChange={(event) => updateCandidate(row.id, "candidate", event.target.value)} placeholder={"Nama / nomor calon " + (index + 1)} className="min-w-0 rounded-xl border border-[#304966] bg-[#091A2F] px-3 py-3 text-xs text-white placeholder:text-[#7186A0]" />
                      <input inputMode="numeric" pattern="[0-9]*" value={row.votes} onChange={(event) => updateCandidate(row.id, "votes", event.target.value.replace(/[^0-9]/g, ""))} placeholder="Suara" aria-label={"Jumlah suara calon " + (index + 1)} className="min-w-0 rounded-xl border border-[#304966] bg-[#091A2F] px-2 py-3 text-xs text-white placeholder:text-[#7186A0]" />
                      <button type="button" onClick={() => removeCandidate(row.id)} aria-label="Hapus calon" className="h-8 rounded-lg border border-[#304966] text-[#AFC0D4]">×</button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <NumberField label="Jumlah suara sah" value={progress.counting.validVotes} onChange={(value) => updateCounting("validVotes", value)} />
                <NumberField label="Jumlah suara tidak sah" value={progress.counting.invalidVotes} onChange={(value) => updateCounting("invalidVotes", value)} />
              </div>
              <button type="submit" className="mt-4 min-h-12 w-full rounded-xl bg-[#D7B653] px-4 py-3 text-sm font-extrabold text-[#071426]">Simpan Catatan Sementara</button>
              {countingNotice && <Notice text={countingNotice} />}
              <p className="mt-3 text-[11px] leading-5 text-[#8298B1]">Jenis kolom dan daftar calon perlu disesuaikan operator dengan jenis pemilihan serta formulir resmi yang berlaku.</p>
            </form>
          )}

          {phase.id === "results" && (
            <div className="mt-5 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
              <h2 className="text-sm font-bold text-white">Salinan C.HASIL</h2>
              <p className="mt-1 text-xs leading-5 text-[#AFC0D4]">Apakah Anda sudah menerima salinan hasil penghitungan dari KPPS?</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => saveCHasilChoice(true)} className={"min-h-11 rounded-xl border text-xs font-bold " + (progress.cHasilReceived === true ? "border-emerald-400 bg-emerald-400/15 text-emerald-200" : "border-[#304966] text-[#DCE6F2]")}>Sudah menerima</button>
                <button type="button" onClick={() => saveCHasilChoice(false)} className={"min-h-11 rounded-xl border text-xs font-bold " + (progress.cHasilReceived === false ? "border-amber-300 bg-amber-300/15 text-amber-100" : "border-[#304966] text-[#DCE6F2]")}>Belum menerima</button>
              </div>
              <label className="mt-4 block">
                <span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Nama file foto C.HASIL (unggah belum aktif)</span>
                <input type="file" accept="image/*" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) setProgress((current) => ({ ...current, cHasilFileName: file.name }));
                }} className="block w-full text-xs text-[#AFC0D4] file:mr-3 file:rounded-lg file:border-0 file:bg-[#D7B653] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#071426]" />
                {progress.cHasilFileName && <span className="mt-2 block text-xs text-emerald-300">Dipilih: {progress.cHasilFileName}</span>}
              </label>
              <p className="mt-3 text-[11px] leading-5 text-[#8298B1]">Saat ini hanya nama file yang dicatat di browser. Foto belum dikirim atau disimpan ke server.</p>
              {notice && <Notice text={notice} />}
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => open("report")} className="min-h-12 rounded-xl border border-[#D7B653]/40 bg-[#D7B653]/10 px-3 py-3 text-xs font-bold text-[#E8CA78]">Laporkan Kejadian</button>
            <button type="button" onClick={() => open("help")} className="min-h-12 rounded-xl border border-[#304966] px-3 py-3 text-xs font-bold text-[#DCE6F2]">Hubungi Operator</button>
          </div>
        </section>
      ))}

      {view === "report" && (
        <section>
          <Back onClick={() => open("home")} />
          <h1 className="text-2xl font-extrabold text-white">Laporkan Kejadian</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Tuliskan apa yang Anda lihat atau alami. Gunakan kalimat singkat, jelas, dan sesuai fakta.</p>
          <form onSubmit={submitIncident} className="mt-5 space-y-4 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
            <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Tahap kejadian</span><select value={reportPhase} onChange={(event) => setReportPhase(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 text-sm text-white"><option>Sebelum pemungutan</option><option>Pemungutan suara</option><option>Penghitungan suara</option><option>Setelah penghitungan</option></select></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Jenis kejadian</span><select value={category} onChange={(event) => setCategory(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 text-sm text-white"><option>Kejadian saat pemungutan</option><option>Kendala surat mandat</option><option>Kendala kehadiran</option><option>Kendala saat penghitungan</option><option>Perbedaan pencatatan hasil</option><option>Keberatan saksi</option><option>Kendala menerima salinan hasil</option><option>Lainnya</option></select></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Apa yang terjadi?</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={5} placeholder="Tuliskan waktu, kejadian, dan fakta yang Anda lihat..." className="w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 py-3 text-sm text-white placeholder:text-[#7186A0]" /></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Apakah sudah disampaikan kepada Ketua KPPS?</span><select value={reportedToKpps} onChange={(event) => setReportedToKpps(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 text-sm text-white"><option>Belum</option><option>Sudah</option><option>Tidak dapat disampaikan</option></select></label>
            <button type="submit" className="min-h-12 w-full rounded-xl bg-[#D7B653] px-4 py-3 text-sm font-extrabold text-[#071426]">Simpan Catatan Kejadian</button>
            {notice && <Notice text={notice} />}
            <p className="text-[11px] leading-5 text-[#8298B1]">Catatan ini hanya tersimpan lokal pada pratinjau. Pengiriman laporan kepada operator belum aktif.</p>
          </form>
          {reportsForPhase.length > 0 && (
            <div className="mt-5 space-y-2">
              <h2 className="text-sm font-bold text-white">Catatan pada tahap ini</h2>
              {reportsForPhase.map((report) => <article key={report.id} className="rounded-xl border border-[#2B4565] bg-[#10243D] p-3"><div className="flex items-center justify-between gap-2"><strong className="text-xs text-white">{report.category}</strong><span className="text-[10px] text-[#8298B1]">{new Date(report.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</span></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#C3D0E0]">{report.description}</p><p className="mt-2 text-[10px] text-[#9FB0C4]">Disampaikan kepada Ketua KPPS: {report.reportedToKpps}</p></article>)}
            </div>
          )}
        </section>
      )}

      {view === "guide" && (
        <section>
          <Back onClick={() => open("home")} />
          <h1 className="text-2xl font-extrabold text-white">Panduan Bertugas</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Aplikasi membantu mencatat tugas. Saksi tetap mengikuti arahan KPPS dan ketentuan resmi yang berlaku.</p>
          <div className="mt-5 space-y-3">
            {phases.map((phase) => <div key={phase.id} className="rounded-2xl border border-[#2B4565] bg-[#10243D] p-4"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#D7B653]">Tahap {phase.number}</p><h2 className="mt-1 text-sm font-bold text-white">{phase.title}</h2><p className="mt-1 text-xs leading-5 text-[#AFC0D4]">{phase.description}</p><button type="button" onClick={() => open(phase.id)} className="mt-3 text-xs font-bold text-[#E8CA78]">Buka checklist →</button></div>)}
          </div>
          <div className="mt-4 rounded-2xl border border-[#D7B653]/25 bg-[#D7B653]/[.08] p-4 text-xs leading-5 text-[#E8D59A]">Apabila ada ketidaksesuaian, sampaikan kepada Ketua KPPS dan pastikan keberatan dicatat dengan mekanisme resmi. Laporan di aplikasi tidak menggantikan formulir keberatan resmi.</div>
        </section>
      )}

      {view === "help" && (
        <section>
          <Back onClick={() => open("home")} />
          <h1 className="text-2xl font-extrabold text-white">Bantuan Operator</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Hubungi koordinator atau operator yang memberikan akun dan penugasan kepada Anda.</p>
          <div className="mt-5 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4"><h2 className="text-sm font-bold text-white">Siapkan informasi berikut</h2><ul className="mt-3 space-y-2 text-xs leading-5 text-[#AFC0D4]"><li>• Nama yang terdaftar pada akun.</li><li>• Wilayah dan nomor TPS sesuai surat penugasan.</li><li>• Tahap tugas yang sedang dijalankan.</li><li>• Ceritakan kendala dan kapan terjadi.</li></ul></div>
          <div className="mt-3 rounded-2xl border border-[#D7B653]/25 bg-[#D7B653]/[.08] p-4 text-xs leading-5 text-[#E8D59A]">Jangan membagikan kata sandi atau kode verifikasi kepada siapa pun. Jika ada keadaan mendesak, gunakan jalur komunikasi resmi koordinator.</div>
        </section>
      )}

      <p className="mt-8 text-center text-[10px] text-[#7186A0]">Akun: {email || "Pengguna Saksi"} · BSNPG ONE Saksi</p>
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#29415F] bg-[#09182A]/95 px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[560px] items-center justify-around">
          <BottomNav active={view === "home"} label="Beranda" icon="⌂" onClick={() => open("home")} />
          <BottomNav active={view === "stages" || phases.some((phase) => phase.id === view)} label="Tahapan" icon="☷" onClick={() => open("stages")} />
          <BottomNav active={view === "report"} label="Kejadian" icon="!" onClick={() => open("report")} />
          <BottomNav active={view === "guide"} label="Panduan" icon="?" onClick={() => open("guide")} />
          <BottomNav active={view === "help"} label="Bantuan" icon="☎" onClick={() => open("help")} />
        </div>
      </nav>
    </div>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#91A5BC]">{label}</p><p className="mt-1 text-sm font-semibold text-white">{value}</p></div>;
}

function PhaseCard({ phase, completed, total, percent, onClick }: { phase: PhaseConfig; completed: number; total: number; percent: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full rounded-2xl border border-[#2B4565] bg-[#10243D] p-4 text-left transition hover:border-[#D7B653]/50">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D7B653]/12 text-sm font-black text-[#E8CA78]">{phase.number}</span>
        <span className="min-w-0 flex-1"><strong className="block text-sm leading-5 text-white">{phase.title}</strong><small className="mt-1 block text-xs leading-5 text-[#9FB0C4]">{phase.description}</small></span>
        <span className="text-[#E8CA78]">→</span>
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px]"><span className="text-[#AFC0D4]">{completed} dari {total} langkah selesai</span><strong className={percent === 100 ? "text-emerald-300" : "text-[#E8CA78]"}>{percent}%</strong></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#263D59]"><div className="h-full rounded-full bg-[#D7B653]" style={{ width: percent + "%" }} /></div>
    </button>
  );
}

function QuickAction({ title, detail, symbol, onClick }: { title: string; detail: string; symbol: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="rounded-2xl border border-[#2B4565] bg-[#10243D] p-4 text-left"><span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7B653]/12 text-lg font-black text-[#E8CA78]">{symbol}</span><strong className="block text-xs text-white">{title}</strong><small className="mt-1 block text-[10px] leading-4 text-[#9FB0C4]">{detail}</small></button>;
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="mt-3 block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">{label}</span><input inputMode="numeric" pattern="[0-9]*" value={value} onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, ""))} placeholder="Isi angka" className="min-h-11 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 py-2 text-sm text-white placeholder:text-[#7186A0]" /></label>;
}

function Back({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="mb-4 text-sm font-semibold text-[#E8CA78]">← Kembali ke beranda</button>;
}

function BottomNav({ active, label, icon, onClick }: { active: boolean; label: string; icon: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={"flex min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-semibold " + (active ? "text-[#E8CA78]" : "text-[#8FA2B8]")}><span className="text-xl leading-5">{icon}</span>{label}</button>;
}

function Notice({ text }: { text: string }) {
  return <div role="status" className="mt-4 rounded-xl border border-[#D7B653]/30 bg-[#D7B653]/[.10] px-4 py-3 text-xs leading-5 text-[#E8D59A]">{text}</div>;
}
