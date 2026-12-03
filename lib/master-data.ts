/**
 * Central reference values shared by prototype and integrated workspaces.
 * Update category options here so forms and reporting use one controlled vocabulary.
 */
export const activityCategories = [
  "Koordinasi",
  "Administrasi",
  "Pelatihan",
  "Sosialisasi",
  "Operasional",
  "Monitoring",
  "Evaluasi",
  "Teknologi",
  "Organisasi",
  "Pengembangan SDM",
  "Orientasi",
  "Simulasi",
  "Lainnya",
] as const;

export const reportCategories = [
  "Kendala kehadiran",
  "Kendala logistik",
  "Koneksi dan perangkat",
  "Kelengkapan administrasi",
  "Koordinasi wilayah",
  "Ketidaksesuaian prosedur",
  "Permintaan informasi",
  "Insiden",
  "Lainnya",
] as const;

export const documentCategories = [
  "Pedoman",
  "Template",
  "Formulir",
  "Panduan",
  "Materi Academy",
  "SOP",
  "Checklist",
  "Register",
  "Berita Acara",
  "Laporan",
  "Teknis",
  "Kalender",
  "Lainnya",
] as const;

export const activityStatusStyles: Record<string, string> = {
  Direncanakan: "bg-slate-100 text-slate-700 ring-slate-200",
  Berlangsung: "bg-sky-50 text-sky-800 ring-sky-200",
  Selesai: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export const reportStatusStyles: Record<string, string> = {
  Diterima: "bg-sky-50 text-sky-800 ring-sky-200",
  Ditinjau: "bg-amber-50 text-amber-800 ring-amber-200",
  "Perlu informasi": "bg-orange-50 text-orange-800 ring-orange-200",
  Ditindaklanjuti: "bg-violet-50 text-violet-800 ring-violet-200",
  Selesai: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Draft: "bg-slate-100 text-slate-700 ring-slate-200",
  Final: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export const priorityStyles: Record<string, string> = {
  Rendah: "bg-slate-100 text-slate-700",
  Sedang: "bg-sky-50 text-sky-800",
  Tinggi: "bg-orange-50 text-orange-800",
  Mendesak: "bg-rose-50 text-rose-800",
};
