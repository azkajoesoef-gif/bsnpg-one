"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type WorkspaceModule =
  | "command-center"
  | "witness-management"
  | "portal-saksi"
  | "pengamanan-suara"
  | "input-data"
  | "personel"
  | "organisasi"
  | "academy"
  | "kegiatan"
  | "laporan"
  | "dokumen"
  | "ai-assistant";

type RelatedLink = { label: string; href: string; description: string };
type WorkspaceGuide = {
  eyebrow: string;
  title: string;
  description: string;
  steps: string[];
  links: RelatedLink[];
  dataNote: string;
};

const guides: Record<WorkspaceModule, WorkspaceGuide> = {
  "witness-management": {
    eyebrow: "MANAJEMEN SAKSI",
    title: "Pengelolaan saksi",
    description: "Ruang kerja admin untuk pendaftaran, verifikasi, penempatan, dan pemantauan saksi.",
    steps: ["Tinjau pendaftar", "Verifikasi data", "Atur TPS dan koordinator", "Pantau laporan"],
    links: [{ label: "Aplikasi Saksi", href: "/saksi/login", description: "Workspace lapangan" }, { label: "Dokumen", href: "/dokumen", description: "Panduan dan mandat" }],
    dataNote: "Data contoh hanya tersedia pada akun uji dan tersimpan lokal di browser.",
  },
  "command-center": {
    eyebrow: "PUSAT KENDALI",
    title: "Gambaran operasional",
    description: "Ringkasan mengarahkan pengguna ke modul sumber untuk tindakan dan verifikasi.",
    steps: ["Pantau indikator", "Buka item prioritas", "Tindak lanjuti di modul sumber"],
    links: [{ label: "Personel", href: "/personel", description: "Direktori dan status" }],
    dataNote: "Angka mengikuti data yang terlihat oleh akun aktif.",
  },
  "portal-saksi": {
    eyebrow: "OPERASI LAPANGAN",
    title: "Panduan lapangan",
    description: "Alur lapangan dibuat ringkas agar tindakan utama mudah dijangkau.",
    steps: ["Periksa penugasan", "Selesaikan checklist", "Catat laporan faktual"],
    links: [{ label: "Dokumen", href: "/dokumen", description: "Panduan dan materi" }, { label: "Laporan", href: "/laporan", description: "Tindak lanjut laporan" }],
    dataNote: "GPS tidak dianggap aktif kecuali tersedia di fitur penugasan.",
  },
  "pengamanan-suara": {
    eyebrow: "OPERASIONAL PEMILU",
    title: "Kontrol pengamanan suara",
    description: "Kelola periode, master TPS, penugasan saksi, sumber hasil, dan pemeriksaan internal.",
    steps: ["Tetapkan konteks periode", "Periksa master TPS dan penugasan", "Catat data beserta referensi sumber", "Lakukan pemeriksaan internal"],
    links: [
      { label: "Pengelolaan Saksi", href: "/pengelolaan-saksi", description: "Profil dan verifikasi saksi" },
      { label: "Aplikasi Saksi", href: "/saksi/login", description: "Pelaporan lapangan" },
      { label: "Dokumen", href: "/dokumen", description: "Arsip referensi" },
    ],
    dataNote: "Mode demo menyimpan data lokal. Pemeriksaan internal bukan penetapan hasil resmi.",
  },
  "input-data": {
    eyebrow: "PUSAT INPUT DATA",
    title: "Urutan pengisian",
    description: "Ikuti urutan data master, operasional, lalu arsip agar input mudah diperiksa dan tidak berulang.",
    steps: ["Buat struktur organisasi", "Isi direktori personel", "Daftarkan saksi dan lengkapi operasional", "Tinjau sebelum menyimpan"],
    links: [
      { label: "Organisasi", href: "/organisasi", description: "Buat struktur unit" },
      { label: "Personel", href: "/personel", description: "Lengkapi direktori" },
      { label: "Command Center", href: "/", description: "Pendaftaran saksi" },
    ],
    dataNote: "Pusat Input Data memberi urutan dan pintasan. Entri pada mode simulasi disimpan lokal di browser.",
  },
  personel: {
    eyebrow: "MANAJEMEN PERSONEL",
    title: "Konteks personel",
    description: "Direktori adalah titik masuk; penempatan dan pengembangan kapasitas terhubung dari sini.",
    steps: ["Temukan anggota", "Periksa status dan unit", "Perbarui data sesuai hak akses"],
    links: [{ label: "Organisasi", href: "/organisasi", description: "Struktur dan penempatan" }, { label: "BSNPG Academy", href: "/academy", description: "Program pengembangan" }],
    dataNote: "Informasi personel mengikuti hasil query dan RLS sesi aktif.",
  },
  organisasi: {
    eyebrow: "TATA KELOLA ORGANISASI",
    title: "Konteks struktur",
    description: "Gunakan tampilan hierarki untuk memahami hubungan unit dan komposisi anggota.",
    steps: ["Pilih unit", "Periksa induk dan pimpinan", "Kelola penugasan anggota"],
    links: [{ label: "Personel", href: "/personel", description: "Direktori anggota" }, { label: "BSNPG Academy", href: "/academy", description: "Pengembangan kapasitas" }],
    dataNote: "Unit dan relasi hanya menampilkan kolom yang tersedia pada skema.",
  },
  academy: {
    eyebrow: "PENGEMBANGAN KAPASITAS",
    title: "Konteks pembelajaran",
    description: "Program, peserta, dan evaluasi mengikuti struktur tabel yang ditemukan dan diizinkan.",
    steps: ["Pilih program", "Periksa partisipasi", "Catat evaluasi atau sertifikat"],
    links: [{ label: "Personel", href: "/personel", description: "Profil anggota" }, { label: "Organisasi", href: "/organisasi", description: "Unit peserta" }],
    dataNote: "Field dan kemampuan bergantung pada skema aktual serta izin RLS.",
  },
  kegiatan: {
    eyebrow: "MANAJEMEN KEGIATAN",
    title: "Konteks kegiatan",
    description: "Agenda menjadi sumber konteks untuk laporan dan dokumen pendukung.",
    steps: ["Rencanakan kegiatan", "Perbarui status", "Dokumentasikan hasil"],
    links: [{ label: "Laporan", href: "/laporan", description: "Hasil dan tindak lanjut" }, { label: "Dokumen", href: "/dokumen", description: "Berkas pendukung" }],
    dataNote: "Status, jadwal, dan ringkasan berasal dari data kegiatan tersimpan.",
  },
  laporan: {
    eyebrow: "VERIFIKASI DAN TINDAK LANJUT",
    title: "Konteks laporan",
    description: "Daftar membantu memusatkan pemeriksaan dan tindak lanjut laporan.",
    steps: ["Buka laporan", "Tinjau isi", "Perbarui status yang tersedia"],
    links: [{ label: "Kegiatan", href: "/kegiatan", description: "Agenda terkait" }, { label: "Dokumen", href: "/dokumen", description: "Lampiran dan referensi" }],
    dataNote: "Alur status mengikuti nilai yang tersedia; tidak ada approval baru yang ditambahkan.",
  },
  dokumen: {
    eyebrow: "ARSIP DOKUMEN",
    title: "Konteks berkas",
    description: "Metadata dan file dikelola sebagai satu repositori dengan akses sesuai sesi.",
    steps: ["Temukan dokumen", "Periksa metadata", "Unduh atau kelola berkas"],
    links: [{ label: "Laporan", href: "/laporan", description: "Referensi laporan" }, { label: "Kegiatan", href: "/kegiatan", description: "Kegiatan terkait" }],
    dataNote: "Unduhan memakai signed URL dengan masa berlaku yang ditetapkan server.",
  },
  "ai-assistant": {
    eyebrow: "ASISTEN ANALISIS",
    title: "Konteks AI",
    description: "Gunakan AI sebagai pendamping analisis, bukan sumber otoritatif data organisasi.",
    steps: ["Ajukan pertanyaan spesifik", "Periksa jawaban dan konteks", "Verifikasi pada modul sumber"],
    links: [{ label: "Personel", href: "/personel", description: "Data anggota" }, { label: "Laporan", href: "/laporan", description: "Status laporan" }],
    dataNote: "Kemampuan dan provider mengikuti status yang dikembalikan layanan AI.",
  },
};

function RailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="context-card">
      <h3 className="context-card-title">{title}</h3>
      {children}
    </section>
  );
}

export function WorkspaceContextRail({
  module,
  demoMode,
}: {
  module: WorkspaceModule;
  demoMode: boolean;
}) {
  const guide = guides[module];
  if (module === "command-center" || module === "witness-management" || module === "portal-saksi") return null;

  return (
    <aside className="workspace-context-rail" aria-label="Konteks ruang kerja">
      <div className="context-rail-heading">
        <span className="context-rail-eyebrow">{guide.eyebrow}</span>
        <h2>{guide.title}</h2>
        <p>{guide.description}</p>
      </div>

      <RailCard title="ALUR KERJA">
        <ol className="context-steps">
          {guide.steps.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </RailCard>

      <RailCard title="RUANG TERKAIT">
        <div className="context-related">
          {guide.links.map((link) => (
            <Link key={link.href} href={link.href} className="context-related-link">
              <span>
                <strong>{link.label}</strong>
                <small>{link.description}</small>
              </span>
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </RailCard>

      <RailCard title="SUMBER DATA">
        <div className="context-data-state">
          <span className={demoMode ? "context-state-dot is-demo" : "context-state-dot"} />
          <strong>{demoMode ? "Mode simulasi" : "Mode terintegrasi"}</strong>
        </div>
        <p className="context-data-note">{demoMode ? "Data contoh bersifat lokal dan tidak mengubah database." : guide.dataNote}</p>
      </RailCard>
    </aside>
  );
}
