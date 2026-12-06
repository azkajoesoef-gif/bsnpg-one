"use client";

import Link from "next/link";

const phases = [
  {
    id: "01",
    phase: "PERSIAPAN",
    title: "Struktur organisasi",
    href: "/organisasi",
    action: "Buka organisasi",
    purpose: "Buat biro, bagian, dan unit pendukung lebih dahulu. Struktur ini menjadi pilihan penempatan ketika personel didaftarkan.",
    fields: ["Biro dan bagian", "Unit pendukung", "Hubungan unit induk"],
    note: "Mulai di sini sebelum mengisi direktori personel.",
    required: true,
  },
  {
    id: "02",
    phase: "PERSIAPAN",
    title: "Direktori personel",
    href: "/personel",
    action: "Buka personel",
    purpose: "Catat identitas, jabatan, unit, wilayah, serta status awal personel.",
    fields: ["Identitas dan kontak", "Biro dan bagian", "Wilayah dan status"],
    note: "Unit diambil dari struktur organisasi yang sudah dibuat.",
    required: true,
  },
  {
    id: "03",
    phase: "PEMBEKALAN",
    title: "Program Academy",
    href: "/academy",
    action: "Buka Academy",
    purpose: "Siapkan jenis program, jadwal, kapasitas, dan progres pembekalan.",
    fields: ["Nama dan jenis program", "Tanggal pelaksanaan", "Kapasitas dan progres"],
    note: "Opsional pada tahap awal; dapat dilengkapi sesuai kebutuhan.",
    required: false,
  },
  {
    id: "04",
    phase: "OPERASIONAL",
    title: "Pendaftaran saksi",
    href: "/",
    action: "Buka Command Center",
    purpose: "Masukkan identitas saksi dan wilayah administrasi. Pendaftar dimulai dengan status perlu verifikasi.",
    fields: ["Nama dan kontak", "Kota/kabupaten", "Kecamatan dan kelurahan"],
    note: "Penempatan TPS dilakukan setelah proses verifikasi. Jangan mengisi titik atau penugasan yang belum dipastikan.",
    required: true,
  },
  {
    id: "05",
    phase: "OPERASIONAL",
    title: "Kegiatan",
    href: "/kegiatan",
    action: "Buka kegiatan",
    purpose: "Rencanakan agenda, kategori, waktu, lokasi, dan tujuan kegiatan.",
    fields: ["Nama dan kategori", "Tanggal dan lokasi", "Ringkasan / tujuan"],
    note: "Status awal dibuat sebagai Direncanakan dan bisa diperbarui kemudian.",
    required: false,
  },
  {
    id: "06",
    phase: "OPERASIONAL",
    title: "Laporan",
    href: "/laporan",
    action: "Buka laporan",
    purpose: "Catat kejadian atau kendala dengan kategori, prioritas, pelapor, wilayah, dan uraian yang jelas.",
    fields: ["Judul, kategori, prioritas", "Pelapor dan wilayah", "Uraian dan tindak lanjut"],
    note: "Pisahkan fakta yang diamati dari dugaan atau kesimpulan.",
    required: false,
  },
  {
    id: "07",
    phase: "ARSIP",
    title: "Dokumen",
    href: "/dokumen",
    action: "Buka dokumen",
    purpose: "Catat metadata, kategori, deskripsi, dan referensi file untuk bahan pendukung.",
    fields: ["Nama dan kategori", "Deskripsi", "Referensi file"],
    note: "Dalam mode simulasi hanya nama file yang dicatat, bukan isi berkas.",
    required: false,
  },
];

export function InputDataCenter({ demoMode }: { demoMode: boolean }) {
  return (
    <div className="input-center space-y-6">
      <header className="input-center-header">
        <div>
          <p className="input-center-eyebrow">PANDUAN PENGISIAN · DATA SIMULASI</p>
          <h1>Pusat Input Data</h1>
          <p className="input-center-intro">
            Ikuti urutan ini agar data saling mendukung, tidak perlu diisi berulang, dan mudah diperiksa sebelum disimpan.
          </p>
        </div>
        <div className="input-center-mode">
          <span className="input-center-mode-dot" />
          <span>{demoMode ? "Mode simulasi" : "Mode terintegrasi"}</span>
        </div>
      </header>

      <section className="input-center-sequence" aria-label="Urutan pengisian yang disarankan">
        <div className="input-center-sequence-heading">
          <strong>Urutan kerja yang disarankan</strong>
          <span>7 langkah · tidak semua langkah wajib</span>
        </div>
        <div className="input-center-sequence-track">
          {phases.map((item, index) => (
            <Link key={item.id} href={item.href} className="input-center-sequence-item">
              <span>{item.id}</span>
              <small>{item.title}</small>
              {index < phases.length - 1 && <i aria-hidden="true" />}
            </Link>
          ))}
        </div>
      </section>

      <section className="input-center-phase">
        <div className="input-center-phase-heading">
          <span>01 — 03</span>
          <div><h2>Persiapan data</h2><p>Bangun struktur dan data personel terlebih dahulu.</p></div>
        </div>
        <div className="input-center-grid">
          {phases.slice(0, 3).map((item) => <InputStep key={item.id} item={item} />)}
        </div>
      </section>

      <section className="input-center-phase">
        <div className="input-center-phase-heading">
          <span>04 — 06</span>
          <div><h2>Operasional</h2><p>Daftarkan saksi, susun kegiatan, lalu catat laporan.</p></div>
        </div>
        <div className="input-center-grid">
          {phases.slice(3, 6).map((item) => <InputStep key={item.id} item={item} />)}
        </div>
      </section>

      <section className="input-center-phase">
        <div className="input-center-phase-heading">
          <span>07</span>
          <div><h2>Arsip dan referensi</h2><p>Lengkapi dokumentasi pendukung.</p></div>
        </div>
        <div className="input-center-grid input-center-grid-single">
          <InputStep item={phases[6]} />
        </div>
      </section>

      <section className="input-center-rules">
        <h2>Aturan pengisian</h2>
        <div className="input-center-rules-grid">
          <article><strong>Isi sekali, periksa sebelum simpan</strong><p>Setiap formulir menggunakan tahapan Identitas → Rincian → Periksa. Gunakan tombol Kembali untuk mengoreksi data.</p></article>
          <article><strong>Lengkapi yang wajib dahulu</strong><p>Kolom bertanda * harus diisi. Informasi yang memang belum tersedia boleh dibiarkan kosong bila ditandai opsional.</p></article>
          <article><strong>Jangan mengarang data lapangan</strong><p>TPS, penugasan, koordinat, dan status operasional hanya diisi setelah ada dasar yang dapat diverifikasi.</p></article>
          <article><strong>{demoMode ? "Perubahan masih lokal" : "Penyimpanan terintegrasi"}</strong><p>{demoMode ? "Data yang disimpan pada tahap ini hanya berada di penyimpanan browser untuk simulasi. Belum dikirim ke Supabase dan tidak tersinkron antarperangkat." : "Data mengikuti mekanisme penyimpanan modul dan hak akses akun. Pastikan setiap perubahan sudah mendapat konfirmasi berhasil."}</p></article>
        </div>
      </section>
    </div>
  );
}

function InputStep({ item }: { item: (typeof phases)[number] }) {
  return (
    <article className="input-center-card">
      <div className="input-center-card-top">
        <span className="input-center-number">{item.id}</span>
        <span className="input-center-card-phase">{item.phase}</span>
        <span className={item.required ? "input-center-tag is-required" : "input-center-tag"}>{item.required ? "Utama" : "Opsional"}</span>
      </div>
      <h3>{item.title}</h3>
      <p className="input-center-purpose">{item.purpose}</p>
      <ul>{item.fields.map((field) => <li key={field}>{field}</li>)}</ul>
      <p className="input-center-note">{item.note}</p>
      <Link href={item.href} className="input-center-link">{item.action}<span aria-hidden="true">→</span></Link>
    </article>
  );
}
