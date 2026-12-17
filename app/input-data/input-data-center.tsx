"use client";

import Link from "next/link";

const phases = [
  {
    id: "01",
    phase: "PERSIAPAN",
    title: "Struktur organisasi",
    href: "/organisasi",
    action: "Tambah unit organisasi",
    liveAction: "Buka organisasi",
    purpose: "Susun biro, bagian, dan unit pendukung terlebih dahulu. Struktur ini menjadi pilihan penempatan personel.",
    fields: ["Jenis unit dan nama", "Biro induk untuk bagian", "Hubungan antarunit"],
    note: "Mulai dari sini. Penambahan unit pada mode demo bukan pengesahan SK atau struktur resmi.",
    required: true,
  },
  {
    id: "02",
    phase: "PERSIAPAN",
    title: "Direktori personel",
    href: "/personel",
    action: "Tambah personel",
    liveAction: "Buka personel",
    purpose: "Catat identitas, jabatan, penempatan biro/bagian, wilayah, dan status awal.",
    fields: ["Nama dan jabatan", "Biro, bagian, dan wilayah", "Kontak opsional"],
    note: "Pilihan penempatan mengikuti struktur organisasi yang sudah disusun.",
    required: true,
  },
  {
    id: "03",
    phase: "PEMBEKALAN",
    title: "Program Academy",
    href: "/academy",
    action: "Tambah program Academy",
    liveAction: "Buka Academy",
    purpose: "Siapkan katalog program, jenis pembelajaran, jadwal, kapasitas, dan progres.",
    fields: ["Nama dan jenis program", "Tanggal pelaksanaan", "Kapasitas dan progres"],
    note: "Opsional. Lengkapi ketika program pembekalan sudah siap direncanakan.",
    required: false,
  },
  {
    id: "04",
    phase: "OPERASIONAL",
    title: "Pendaftaran saksi",
    href: "/pengelolaan-saksi",
    action: "Tambah pendaftar",
    liveAction: "Buka Command Center",
    purpose: "Catat identitas pendaftar serta kota, kecamatan, dan kelurahan tempat pendaftar akan diproses.",
    fields: ["Nama dan kontak", "Kota/kabupaten administrasi", "Kecamatan dan kelurahan"],
    note: "TPS dan penugasan belum wajib saat pendaftaran. Status awal selalu Perlu verifikasi.",
    required: true,
  },
  {
    id: "05",
    phase: "OPERASIONAL",
    title: "Kegiatan",
    href: "/kegiatan",
    action: "Tambah kegiatan",
    liveAction: "Buka kegiatan",
    purpose: "Rencanakan agenda organisasi dengan kategori, waktu, lokasi, dan tujuan yang jelas.",
    fields: ["Nama dan kategori", "Tanggal dan lokasi", "Ringkasan atau tujuan"],
    note: "Status awal kegiatan adalah Direncanakan.",
    required: false,
  },
  {
    id: "06",
    phase: "OPERASIONAL",
    title: "Laporan",
    href: "/laporan",
    action: "Buat laporan",
    liveAction: "Buka laporan",
    purpose: "Catat informasi, kendala, atau kejadian dengan klasifikasi dan konteks yang bisa ditindaklanjuti.",
    fields: ["Judul, kategori, dan prioritas", "Pelapor dan wilayah", "Uraian faktual"],
    note: "Pisahkan fakta yang diamati dari dugaan atau kesimpulan.",
    required: false,
  },
  {
    id: "07",
    phase: "ARSIP",
    title: "Dokumen",
    href: "/dokumen",
    action: "Tambah dokumen",
    liveAction: "Buka dokumen",
    purpose: "Catat metadata dokumen agar referensi administrasi mudah ditemukan kembali.",
    fields: ["Nama dan kategori", "Deskripsi opsional", "Nama file referensi"],
    note: "Pada mode simulasi, konten file tidak diunggah; hanya metadata dan nama file yang dicatat.",
    required: false,
  },
] as const;

const inputStages = [
  { id: "01", title: "Data utama", detail: "Identitas dan klasifikasi" },
  { id: "02", title: "Detail / konteks", detail: "Penempatan dan informasi pendukung" },
  { id: "03", title: "Periksa dan simpan", detail: "Tinjau ringkasan sebelum disimpan" },
];

const groups = [
  {
    range: "01 — 03",
    title: "Persiapan data",
    description: "Bangun struktur, masukkan personel, lalu siapkan pembekalan bila diperlukan.",
    items: phases.slice(0, 3),
  },
  {
    range: "04 — 06",
    title: "Operasional",
    description: "Daftarkan saksi terlebih dahulu. Kegiatan dan laporan dapat ditambahkan sesuai kebutuhan.",
    items: phases.slice(3, 6),
  },
  {
    range: "07",
    title: "Arsip dan referensi",
    description: "Simpan metadata dokumen pendukung tanpa menganggap file demo sebagai arsip resmi.",
    items: phases.slice(6),
  },
];

export function InputDataCenter({ demoMode }: { demoMode: boolean }) {
  return (
    <div className="input-center space-y-6">
      <header className="input-center-header">
        <div>
          <p className="input-center-eyebrow">RUANG KERJA · PANDUAN PENGISIAN</p>
          <h1>Pusat Input Data</h1>
          <p className="input-center-intro">
            Pilih jenis data yang akan dimasukkan. Setiap formulir dibuka langsung dalam alur bertahap, sehingga pengguna tidak perlu mencari tombol tambah di dalam modul.
          </p>
        </div>
        <div className="input-center-mode">
          <span className="input-center-mode-dot" />
          <span>{demoMode ? "Mode simulasi · data lokal" : "Mode terintegrasi"}</span>
        </div>
      </header>

      {demoMode && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
          <strong>PREVIEW / DATA CONTOH.</strong> Perubahan disimpan di browser ini saja. Tidak dikirim ke Supabase, tidak mengunggah file ke server, dan tidak tersinkron antarperangkat.
        </div>
      )}

      <section className="input-center-sequence" aria-label="Tahapan formulir">
        <div className="input-center-sequence-heading">
          <strong>Satu pola untuk seluruh formulir</strong>
          <span>3 tahap · validasi sebelum lanjut</span>
        </div>
        <div className="input-center-sequence-track" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          {inputStages.map((stage, index) => (
            <div key={stage.id} className="input-center-sequence-item">
              <span>{stage.id}</span>
              <small><strong>{stage.title}</strong><br />{stage.detail}</small>
              {index < inputStages.length - 1 && <i aria-hidden="true" />}
            </div>
          ))}
        </div>
      </section>

      {groups.map((group) => (
        <section key={group.range} className="input-center-phase">
          <div className="input-center-phase-heading">
            <span>{group.range}</span>
            <div>
              <h2>{group.title}</h2>
              <p>{group.description}</p>
            </div>
          </div>
          <div className={"input-center-grid" + (group.items.length === 1 ? " input-center-grid-single" : "")}>
            {group.items.map((item) => (
              <InputStep key={item.id} item={item} demoMode={demoMode} />
            ))}
          </div>
        </section>
      ))}

      <section className="input-center-rules">
        <h2>Aturan pengisian yang perlu diingat</h2>
        <div className="input-center-rules-grid">
          <article>
            <strong>Isi yang wajib dahulu</strong>
            <p>Kolom bertanda * harus diisi. Kolom opsional boleh dibiarkan kosong bila informasinya memang belum tersedia.</p>
          </article>
          <article>
            <strong>Periksa sebelum menyimpan</strong>
            <p>Gunakan tombol Kembali untuk koreksi. Simpan hanya setelah ringkasan sesuai dengan input yang dimaksud.</p>
          </article>
          <article>
            <strong>Jangan menetapkan data lebih awal</strong>
            <p>TPS, koordinator, penugasan, dan koordinat tidak dibuat otomatis pada pendaftaran awal. Lengkapi setelah ada dasar verifikasi.</p>
          </article>
          <article>
            <strong>{demoMode ? "Data tetap lokal" : "Ikuti akses akun"}</strong>
            <p>{demoMode ? "Data simulasi hanya ada pada browser dan perangkat ini. Data tidak mewakili personel, saksi, TPS, atau penugasan resmi." : "Penyimpanan mengikuti hak akses dan mekanisme modul. Periksa notifikasi setelah setiap penyimpanan."}</p>
          </article>
        </div>
      </section>
    </div>
  );
}

function InputStep({
  item,
  demoMode,
}: {
  item: (typeof phases)[number];
  demoMode: boolean;
}) {
  const href = demoMode ? item.href + "?buat=1" : item.href;
  return (
    <article className="input-center-card">
      <div className="input-center-card-top">
        <span className="input-center-number">{item.id}</span>
        <span className="input-center-card-phase">{item.phase}</span>
        <span className={item.required ? "input-center-tag is-required" : "input-center-tag"}>
          {item.required ? "Utama" : "Opsional"}
        </span>
      </div>
      <h3>{item.title}</h3>
      <p className="input-center-purpose">{item.purpose}</p>
      <ul>{item.fields.map((field) => <li key={field}>{field}</li>)}</ul>
      <p className="input-center-note">{item.note}</p>
      <Link href={href} className="input-center-link">
        {demoMode ? item.action : item.liveAction}
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
