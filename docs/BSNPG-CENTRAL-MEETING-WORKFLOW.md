# Alur Kerja BSNPG TPS — Materi Rapat BSNPG Pusat

Status: pemetaan materi rapat ke workflow preview BSNPG ONE. Dokumen ini bukan Peraturan Organisasi, SK, atau instruksi resmi yang diterbitkan oleh BSNPG Pusat.

## 1. Isi materi rapat yang dijadikan acuan

Materi yang dibagikan pada rapat memuat lima langkah:

1. **Cetak dan buka DPT Pemilu 2024** sesuai wilayah TPS masing-masing. Pelaksanaan disebut dikerjakan oleh BSNPG Kabupaten/Kota.
2. **Ceklis DPT** sesuai kemampuan dan komitmen dengan batas maksimal 50% dari daftar DPT pada setiap TPS.
3. **Visitasi/verifikasi wilayah** menggunakan hasil ceklis sebagai pedoman kerja lapangan dan Google Maps sebagai rujukan wilayah.
4. **Pembentukan jaringan BSNPG TPS** dari hasil verifikasi. Materi menyebut 10 orang sebagai Pengurus BSNPG TPS dan personel lainnya sebagai Anggota BSNPG TPS. SK disebut diterbitkan/dipegang oleh BSNPG Kabupaten/Kota.
5. **Pemeliharaan basis data jaringan** sebagai basis data organisasi menuju Pemilu 2029.

Istilah dan angka di atas dipertahankan mengikuti materi rapat yang dibagikan. Rincian teknis yang tidak dijelaskan dalam materi tidak dianggap sebagai kebijakan resmi.

## 2. Terjemahan ke dalam BSNPG ONE

Alur tersebut ditambahkan sebagai dua tab di dalam **Pengamanan Suara**. Tidak dibuat biro, bagian, atau jabatan baru pada struktur organisasi DKI.

### A. Ceklis DPT & Visitasi

Setiap record terhubung ke satu kode TPS pada master TPS dan menyimpan angka agregat berikut:

- Jumlah DPT per TPS.
- Jumlah ceklis.
- Target visitasi dari hasil ceklis.
- Visitasi yang selesai.
- Hasil verifikasi agregat.
- Label sumber rekap dan catatan administrasi.

Validasi batas ceklis menggunakan pembulatan ke bawah dari 50% total DPT per TPS. Target visitasi tidak boleh melebihi jumlah ceklis; kunjungan selesai tidak boleh melebihi target; dan hasil terverifikasi tidak boleh melebihi kunjungan selesai.

**Batas data:** preview tidak menyimpan daftar nama pemilih, NIK, nomor KK, nomor telepon pemilih, alamat rumah, koordinat rumah, maupun preferensi politik. Tidak ada daftar pemilih individu yang diimpor ke browser. Peta/visitasi di level rumah tidak dibuat dari perkiraan lokasi. Rujukan wilayah tetap berada pada tingkat TPS, kelurahan, kecamatan, dan kota/kabupaten.

### B. Jaringan BSNPG TPS & Register SK

- Kandidat berasal dari profil saksi yang sudah berstatus terverifikasi/siap ditugaskan pada register saksi.
- Maksimal 10 personel pertama pada TPS dicatat sebagai **Pengurus BSNPG TPS**.
- Personel berikutnya dicatat sebagai **Anggota BSNPG TPS**.
- Satu profil hanya dapat masuk ke satu jaringan TPS pada simulasi.
- Perubahan susunan anggota membatalkan metadata SK terdahulu di preview agar metadata tidak tetap terlihat cocok dengan susunan yang telah berubah.
- Register SK menyimpan nomor, tanggal, penerbit BSNPG Kabupaten/Kota, dan nama file referensi saja.
- Direktori jaringan lintas TPS menampilkan seluruh personel, wilayah, kategori jaringan, status profil, dan status metadata SK. Administrator dapat mencari nama/ID/TPS/wilayah, memfilter kota dan kategori, membuka kembali roster TPS, serta mengekspor CSV database jaringan.
- Rekap konsolidasi menampilkan metadata SK per TPS beserta jumlah pengurus/anggota dan dapat diekspor sebagai CSV metadata untuk administrasi BSNPG Kabupaten/Kota.

**Batas dokumen:** preview tidak membuat, menandatangani, menerbitkan, atau mengunggah dokumen SK. Status “metadata tercatat” bukan bukti penerbitan SK. Dokumen SK tetap merupakan dokumen administrasi yang diterbitkan oleh pihak berwenang.

**Batas akses:** materi rapat menyebut SK dipegang pada tingkat BSNPG Kabupaten/Kota. Preview menempatkan register SK pada sisi administrasi dan tidak menampilkan metadata SK pada Portal Saksi. Namun, role-based access control dan RLS belum diterapkan pada fitur preview ini. Jangan gunakan data SK atau personel nyata sampai pembatasan akses backend telah dibuat dan diuji.

## 3. Hubungan dengan modul yang sudah ada

| Tahap | Modul / data |
|---|---|
| Master wilayah/TPS | Pengamanan Suara → Master TPS & Saksi |
| Rekap DPT agregat | Pengamanan Suara → Ceklis DPT & Visitasi |
| Rekap visitasi agregat | Pengamanan Suara → Ceklis DPT & Visitasi |
| Register jaringan TPS | Pengamanan Suara → Jaringan TPS & SK |
| Referensi administrasi SK | Pengamanan Suara → Jaringan TPS & SK |
| Saksi dan kesiapan lapangan | Pengelolaan Saksi dan Portal Saksi |
| Pembekalan personel | BSNPG Academy |
| Ringkasan operasional | Command Center |

Jaringan TPS adalah register operasional untuk komposisi personel pada tingkat TPS. Ini tidak mengubah bagan biro/bagian/unit pendukung BSNPG DKI yang telah ada.

## 4. Ketentuan implementasi preview

- Seluruh record baru disimpan pada localStorage workspace Pengamanan Suara. Tidak ada perubahan Supabase.
- Pemeliharaan database jaringan pada preview terdiri dari pencarian, filter wilayah/kategori, navigasi kembali ke roster TPS, dan ekspor CSV lintas TPS; semua tetap lokal pada browser.
- Data demo tidak tersinkron antarperangkat dan tidak boleh dianggap sebagai daftar personel atau hasil resmi.
- Record lama yang belum memiliki koleksi DPT/jaringan/SK dimuat dengan koleksi kosong agar state workspace lama tidak rusak.
- Aktivitas pembuatan/perubahan rekap DPT, roster, dan metadata SK masuk ke audit workspace.
- Metadata SK dihapus dari register demo ketika roster TPS berubah dan perlu dicatat ulang sesuai susunan terbaru.
- Angka 50% dan 10 personel berasal dari materi rapat. Konfirmasi terhadap Peraturan Organisasi, petunjuk teknis, dan keputusan BSNPG yang berlaku tetap diperlukan sebelum menjadi aturan produksi.
- Referensi DPT 2024 pada label sumber adalah penanda konteks materi, bukan bukti bahwa DPT resmi telah diimpor atau diverifikasi.

## 5. Pekerjaan yang belum termasuk

1. Sinkronisasi database, penyimpanan dokumen SK, serta role/permission per tingkat organisasi.
2. Master wilayah dan TPS produksi yang tervalidasi dengan data penyelenggara/pemerintah.
3. Penerimaan DPT resmi sesuai kewenangan dan dasar pemrosesan yang sah.
4. Penggunaan peta untuk lokasi TPS/area administratif setelah koordinat dan sumbernya diverifikasi.
5. Penerbitan atau penandatanganan SK, termasuk alur persetujuan formal.
6. Konfirmasi PO/aturan mengenai komposisi pengurus, jumlah pengurus, serta mekanisme penyimpanan/pembagian SK.

