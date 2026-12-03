import { organizationBureaus, additionalOrganizationUnits } from "@/lib/organization-structure";
import { demoPersonel, demoTrainingPrograms } from "@/lib/demo-dataset";

export type DemoActivity = {
  id: string; title: string; category: string; date: string; location: string;
  status: "Direncanakan" | "Berlangsung" | "Selesai"; summary: string;
};
export type DemoReport = {
  id: string; title: string; category: string; date: string;
  status: "Draft" | "Ditinjau" | "Final"; summary: string;
};
export type DemoDocument = {
  id: string; title: string; category: string; date: string; description: string; fileName: string;
};
export type DemoPersonnelRecord = {
  id: string; full_name: string; email: string | null; phone: string | null;
  position: string | null; department_id: string | null; status: string | null;
  created_at: string; department_name: string | null;
};
export type DemoDepartment = {
  id: string; name: string; description: string | null; parent_id: string | null; head_member_id: string | null;
};

export const demoDepartments: DemoDepartment[] = [
  {
    id: "demo-department-root",
    name: "BSNPG DKI Jakarta",
    description: "Akar struktur simulasi organisasi.",
    parent_id: null,
    head_member_id: null,
  },
  ...organizationBureaus.flatMap((bureau, index) => {
    const bureauId = "demo-department-bureau-" + String(index + 1).padStart(2, "0");
    return [
      {
        id: bureauId, name: bureau.name,
        description: "Unit contoh dalam struktur demo; bukan pengesahan jabatan.",
        parent_id: "demo-department-root", head_member_id: null,
      },
      ...bureau.sections.map((section, sectionIndex) => ({
        id: bureauId + "-section-" + (sectionIndex + 1),
        name: section,
        description: "Bagian simulasi di bawah " + bureau.name + ".",
        parent_id: bureauId,
        head_member_id: null,
      })),
    ];
  }),
  ...additionalOrganizationUnits.map((name, index) => ({
    id: "demo-department-additional-" + (index + 1),
    name,
    description: "Unit pendukung pada konfigurasi demo.",
    parent_id: "demo-department-root",
    head_member_id: null,
  })),
];

export const demoPersonnelRecords: DemoPersonnelRecord[] = demoPersonel.map((person, index) => {
  const sectionDepartments = demoDepartments.filter((unit) => unit.parent_id?.startsWith("demo-department-bureau-") && unit.id.includes("-section-"));
  const assignedDepartment = sectionDepartments[index % sectionDepartments.length];
  return {
    id: person.id,
    full_name: person.name,
    email: person.email,
    phone: person.phone,
    position: person.position,
    department_id: assignedDepartment.id,
    status: person.status,
    created_at: person.joinedAt,
    department_name: assignedDepartment.name,
  };
});

export type DemoTraining = {
  id: string; title: string; description: string; training_date: string; created_at: string;
};
export const demoTrainings: DemoTraining[] = demoTrainingPrograms.map((program, index) => ({
  id: program.id,
  title: program.title,
  description: program.type + " · " + program.people + " peserta simulasi · progres " + program.progress + "%.",
  training_date: program.date,
  created_at: new Date(Date.UTC(2026, 8, 1 + index)).toISOString(),
}));

const activityTemplates = [
  ["Rapat koordinasi persiapan operasional wilayah","Koordinasi","Jakarta Pusat","Pembahasan daftar tugas, alur pelaporan, dan pembagian tindak lanjut per wilayah."],
  ["Verifikasi administrasi personel dan saksi","Administrasi","Jakarta Selatan","Pemeriksaan kelengkapan berkas, kontak, dan status verifikasi pada dataset demo."],
  ["Bimbingan teknis penggunaan portal saksi","Pelatihan","Jakarta Timur","Simulasi alur masuk, pemilihan profil, checklist, dan pelaporan melalui portal."],
  ["Konsolidasi koordinator tingkat kecamatan","Koordinasi","Jakarta Barat","Penyelarasan jadwal briefing dan daftar koordinator wilayah simulasi."],
  ["Uji coba dashboard pemantauan","Teknologi","Jakarta Utara","Pengujian ringkasan status, sebaran penugasan, dan tampilan monitoring."],
  ["Evaluasi dokumentasi kegiatan","Evaluasi","Kepulauan Seribu","Pemeriksaan contoh lampiran, daftar hadir, dan format notulensi."],
  ["Simulasi eskalasi laporan lapangan","Simulasi","Jakarta Pusat","Latihan klasifikasi prioritas laporan dan alur penanggung jawab."],
  ["Penyusunan bahan pembekalan","Pengembangan SDM","Jakarta Selatan","Penyiapan materi singkat terkait prosedur administrasi dan komunikasi."],
  ["Pemeriksaan daftar titik penugasan","Operasional","Jakarta Timur","Pemeriksaan konsistensi kode TPS demo dan penempatan per kelurahan."],
  ["Sesi orientasi koordinator baru","Orientasi","Jakarta Barat","Pengenalan struktur unit dan mekanisme koordinasi internal."],
  ["Workshop tata kelola dokumen","Administrasi","Jakarta Utara","Simulasi pemberian kategori, versi, dan metadata dokumen organisasi."],
  ["Rapat tinjauan tindak lanjut laporan","Evaluasi","Jakarta Pusat","Peninjauan status laporan terbuka dan kebutuhan informasi tambahan."],
  ["Pelatihan integritas dan kepatuhan","Pelatihan","Jakarta Selatan","Pembahasan prinsip integritas, netralitas prosedural, dan dokumentasi faktual."],
  ["Simulasi komunikasi lintas wilayah","Simulasi","Jakarta Timur","Latihan koordinasi berjenjang menggunakan skenario contoh."],
  ["Pembaruan katalog materi Academy","Pengembangan SDM","Jakarta Barat","Peninjauan deskripsi program, jadwal, kapasitas, dan progres pelatihan."],
  ["Uji penerimaan pengguna portal","Teknologi","Jakarta Utara","Pengumpulan catatan UX dan pemeriksaan konsistensi navigasi aplikasi."],
  ["Rekap bulanan administrasi organisasi","Administrasi","Kepulauan Seribu","Penyusunan contoh rekap bulanan untuk kebutuhan presentasi prototipe."],
  ["Briefing kesiapan operasional","Koordinasi","Jakarta Selatan","Simulasi briefing dan pengecekan kesiapan personel koordinator wilayah."],
] as const;
const activityStatuses: DemoActivity["status"][] = ["Selesai","Selesai","Berlangsung","Direncanakan","Selesai","Berlangsung"];
export const demoActivities: DemoActivity[] = activityTemplates.map((item, index) => ({
  id: "DEMO-AKT-" + String(index + 1).padStart(4, "0"),
  title: item[0], category: item[1],
  date: new Date(Date.UTC(2026, 8 + Math.floor(index / 5), 3 + (index * 2) % 23)).toISOString().slice(0, 10),
  location: item[2],
  status: activityStatuses[index % activityStatuses.length],
  summary: item[3],
}));

const reportTemplates = [
  ["Rekap verifikasi personel wilayah","Personel","Hasil pemeriksaan contoh menunjukkan beberapa berkas masih memerlukan pembaruan."],
  ["Laporan evaluasi briefing koordinator","Koordinasi","Catatan simulasi berisi jadwal, peserta, materi, dan butir tindak lanjut."],
  ["Rekap penggunaan portal saksi","Operasional","Uji alur login, pemilihan profil, checklist, dan pencatatan check-in berjalan pada data demo."],
  ["Evaluasi kegiatan pembekalan","Academy","Ringkasan kehadiran dan umpan balik peserta pelatihan simulasi."],
  ["Catatan kendala konektivitas wilayah","Teknologi","Beberapa skenario koneksi tidak stabil dicatat untuk pengujian prosedur eskalasi."],
  ["Laporan kelengkapan dokumentasi","Administrasi","Pemeriksaan metadata, lampiran, dan konsistensi format berkas simulasi."],
  ["Rekap penugasan per kelurahan","Operasional","Dataset berisi sebaran profil dan kode TPS demo pada wilayah administrasi."],
  ["Laporan tindak lanjut logistik","Logistik","Kebutuhan perlengkapan contoh telah dipetakan menurut prioritas."],
  ["Hasil uji penerimaan pengguna","Teknologi","Masukan uji coba mencakup navigasi, keterbacaan tabel, dan konsistensi status."],
  ["Ringkasan evaluasi Academy","Academy","Progres program, kapasitas, dan kebutuhan materi lanjutan ditinjau."],
  ["Notulensi koordinasi antarunit","Organisasi","Daftar keputusan dan penanggung jawab pada skenario koordinasi internal."],
  ["Rekap pemeliharaan data dummy","Data & Informasi","Pembaruan data contoh memastikan konsistensi ID antarmodul."],
] as const;
const reportStatuses: DemoReport["status"][] = ["Ditinjau","Draft","Final","Ditinjau","Final","Draft"];
export const demoReports: DemoReport[] = reportTemplates.concat(reportTemplates).map((item, index) => ({
  id: "DEMO-RPT-" + String(index + 1).padStart(4, "0"),
  title: item[0], category: item[1],
  date: new Date(Date.UTC(2026, 9 + Math.floor(index / 8), 2 + (index * 3) % 25)).toISOString().slice(0, 10),
  status: reportStatuses[index % reportStatuses.length],
  summary: item[2],
}));

const documentTemplates = [
  ["Pedoman Administrasi Kegiatan","Pedoman","Alur pengajuan, persetujuan, pelaksanaan, dan pelaporan kegiatan.","PDF"],
  ["Template Notulensi Rapat","Template","Format catatan agenda, pembahasan, keputusan, dan tindak lanjut.","DOCX"],
  ["Formulir Verifikasi Personel","Formulir","Contoh checklist verifikasi identitas kontak dan dokumen pendukung.","XLSX"],
  ["Panduan Penggunaan Portal Saksi","Panduan","Panduan demonstrasi login, profil tugas, checklist, dan laporan.","PDF"],
  ["Format Rekapitulasi Wilayah","Template","Struktur rekapitulasi data per kota, kecamatan, kelurahan, dan TPS demo.","XLSX"],
  ["Materi Orientasi Koordinator","Materi Academy","Bahan pengantar tugas koordinasi dan tata kelola data.","PDF"],
  ["Formulir Evaluasi Pelatihan","Formulir","Contoh evaluasi materi, instruktur, fasilitas, dan tindak lanjut.","DOCX"],
  ["SOP Eskalasi Kendala Operasional","SOP","Alur klasifikasi, pencatatan, disposisi, dan penyelesaian kendala.","PDF"],
  ["Daftar Periksa Kesiapan Kegiatan","Checklist","Checklist tempat, perangkat, materi, peserta, dan dokumentasi.","XLSX"],
  ["Template Laporan Kegiatan Wilayah","Template","Format ringkasan pelaksanaan dan lampiran bukti kegiatan.","DOCX"],
  ["Panduan Klasifikasi Laporan","Panduan","Contoh kategori prioritas dan status penanganan laporan.","PDF"],
  ["Register Dokumen Organisasi","Register","Contoh indeks dokumen, pemilik, tanggal, dan status versi.","XLSX"],
  ["Materi Integritas dan Kepatuhan","Materi Academy","Modul pembelajaran etika dan pelaksanaan tugas sesuai prosedur.","PDF"],
  ["Berita Acara Simulasi Internal","Berita Acara","Contoh struktur berita acara untuk skenario uji internal.","DOCX"],
  ["Ringkasan Pengujian Aplikasi","Teknis","Daftar skenario uji, temuan, dan rekomendasi perbaikan prototipe.","PDF"],
  ["Kalender Program Pembekalan","Kalender","Jadwal contoh pelatihan dan konsolidasi periode Desember–Januari.","XLSX"],
  ["Formulir Permintaan Informasi","Formulir","Template pencatatan permintaan data dan respons unit terkait.","DOCX"],
  ["Laporan Evaluasi Bulanan","Laporan","Format ringkasan KPI, isu terbuka, dan rencana tindak lanjut.","PDF"],
] as const;
export const demoDocuments: DemoDocument[] = documentTemplates.map((item, index) => ({
  id: "DEMO-DOC-" + String(index + 1).padStart(4, "0"),
  title: item[0], category: item[1],
  date: new Date(Date.UTC(2026, 7 + Math.floor(index / 5), 4 + index)).toISOString().slice(0, 10),
  description: item[2],
  fileName: "DEMO-" + String(index + 1).padStart(3, "0") + "-" + item[0].toLowerCase().replace(/[^a-z0-9]+/g, "-") + "." + item[3].toLowerCase(),
}));
