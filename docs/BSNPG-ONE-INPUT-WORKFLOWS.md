# BSNPG ONE — Standar Alur Input Data

**Status:** rancangan alur input untuk prototipe simulasi.  
**Penyimpanan saat ini:** browser lokal (localStorage) pada perangkat dan browser yang sama.  
**Belum digunakan:** akun/data Supabase, database organisasi, storage server, koordinat lapangan, dan data saksi/TPS aktual.

Dokumen ini menetapkan pola pengalaman input yang dipakai lintas modul. Ketika integrasi database diaktifkan pada fase berikutnya, alur, label, validasi, dan langkah pengguna dipertahankan; yang diganti adalah adapter penyimpanan dan identitas pencatatnya.

## Prinsip umum

1. **Isi bertahap:** data utama → detail/konteks → periksa dan simpan. Formulir tidak menampilkan seluruh kolom sekaligus.
2. **Wajib jelas:** tanda bintang menunjukkan kolom wajib. Kolom opsional diberi keterangan, bukan dipaksakan.
3. **Tidak meminta data terlalu awal:** informasi yang baru diketahui setelah verifikasi atau penugasan tidak diwajibkan saat pendaftaran awal.
4. **Pilihan terkendali:** kategori, status, wilayah, dan jenis program menggunakan daftar pilihan yang konsisten bila referensinya telah tersedia.
5. **Review sebelum simpan:** langkah terakhir merangkum input sehingga pengguna dapat memeriksa kesalahan sebelum menyimpan.
6. **Konfirmasi setelah simpan:** sistem memberi notifikasi dan menempatkan record baru pada daftar/konteks yang relevan.
7. **Mode simulasi:** semua perubahan prototipe disimpan lokal di browser. Label simulasi selalu terlihat; tidak ada penulisan ke Supabase atau unggah file ke server dari formulir demo.
8. **Tidak membuat fakta:** titik TPS, koordinat saksi, pemilik, nomor SK, atau atribut resmi lain tidak dibuat otomatis sebagai seolah-olah data riil.

## Alur per modul

### Personel

- Tahap 1 — Identitas: nama lengkap* dan jabatan*; email dan nomor telepon opsional.
- Tahap 2 — Penempatan: biro*, bagian*, wilayah*, status awal. Status awal default adalah Perlu verifikasi.
- Tahap 3 — Periksa: ringkasan identitas, kontak, biro, bagian, wilayah, dan status.
- Aksi setelah simpan: record muncul di Direktori Personel dan langsung terpilih; profil dapat diubah dari panel detail.

### Organisasi

- Tahap 1 — Jenis unit dan induk: Biro, Bagian, atau Unit pendukung. Bagian harus memiliki biro induk.
- Tahap 2 — Nama unit*: isi sesuai nomenklatur yang sedang diuji.
- Tahap 3 — Periksa: jenis dan posisi induk ditampilkan sebelum simpan.
- Aksi setelah simpan: struktur simulasi diperbarui. Penambahan ini bukan pengesahan struktur/SK organisasi.

### BSNPG Academy

- Tahap 1 — Program: nama program*, jenis program*, status.
- Tahap 2 — Jadwal dan kapasitas: tanggal pelaksanaan*, kapasitas peserta*, progres 0–100%.
- Tahap 3 — Periksa: nama, jenis, jadwal, kapasitas, progres, dan status.
- Aksi setelah simpan: program tampil di katalog dan dapat diubah dari panel detail.

### Kegiatan

- Tahap 1 — Identitas: nama kegiatan* dan kategori*.
- Tahap 2 — Pelaksanaan: tanggal, lokasi, ringkasan/tujuan opsional.
- Tahap 3 — Periksa: ringkasan dan status awal Direncanakan.
- Aksi setelah simpan: kegiatan tampil di daftar, dapat ditandai selesai atau dihapus dalam mode simulasi.

### Laporan

- Tahap 1 — Klasifikasi: judul*, kategori*, prioritas, tanggal laporan*.
- Tahap 2 — Konteks: nama pelapor*, wilayah*, TPS opsional, uraian laporan* (minimal 8 karakter).
- Tahap 3 — Periksa: klasifikasi, pelapor, wilayah, TPS, uraian, dan status awal Diterima.
- Aksi setelah simpan: laporan masuk ke Pusat Laporan; status dapat diperbarui melalui daftar.

### Dokumen

- Tahap 1 — Identitas: nama dokumen* dan kategori*.
- Tahap 2 — Deskripsi dan referensi file: deskripsi opsional, nama file referensi opsional.
- Tahap 3 — Periksa: metadata dokumen dan nama file.
- Batas simulasi: prototipe hanya menyimpan metadata dan nama file. Konten file tidak dikirim atau disimpan pada server. Pada integrasi nanti, upload file baru diaktifkan setelah bucket, batas ukuran, tipe file, hak akses, dan kebijakan retensi disepakati.

### Pendaftaran saksi

- Tahap 1 — Identitas: nama lengkap* dan nomor kontak opsional.
- Tahap 2 — Wilayah: kota/kabupaten administrasi* dipilih dari enam wilayah DKI; kecamatan* dan kelurahan* diisi sebagai teks; TPS opsional. Isian kecamatan/kelurahan tidak dipilih dari daftar saksi demo karena daftar contoh belum menjadi master wilayah lengkap.
- Tahap 3 — Periksa: identitas dan lokasi administratif. Status awal Perlu verifikasi.
- Prinsip: TPS bukan syarat pendaftaran; pengisian TPS dilakukan pada tahap penempatan setelah verifikasi. Koordinator juga tidak ditetapkan otomatis.
- Aksi setelah simpan: pendaftar tampil di daftar, terpilih sebagai profil aktif, dan tersedia untuk proses verifikasi berikutnya.

### Laporan lapangan melalui Portal Saksi

- Tahap 1 — Klasifikasi: kategori dan prioritas*.
- Tahap 2 — Uraian: keterangan faktual* (minimal 8 karakter) dan lampiran opsional.
- Tahap 3 — Periksa: profil saksi terpilih, wilayah/TPS, kategori, prioritas, keterangan, dan nama lampiran.
- Status awal Diterima. Lampiran hanya mencatat nama file selama simulasi; tidak ada upload server.

## Status dan transisi saat ini

- Personel: Aktif, Perlu verifikasi, Cuti, Nonaktif.
- Program: Direncanakan, Pendaftaran, Berlangsung, Selesai.
- Kegiatan: Direncanakan, Berlangsung, Selesai.
- Laporan: Diterima, Ditinjau, Perlu informasi, Ditindaklanjuti, Selesai.
- Pendaftar saksi: Perlu verifikasi, Terverifikasi, Ditugaskan, Belum check-in, Aktif di TPS, Selesai.

Transisi otomatis antarstatus belum diberlakukan sebagai business rule. Perubahan status tetap eksplisit melalui kontrol pada record terkait.

## Persiapan integrasi database di fase selanjutnya

Sebelum penggunaan data riil, definisikan skema final, ID referensi, peran dan cakupan akses, aturan duplikasi, nomor/format identitas, histori perubahan, kepemilikan data, audit trail, validasi server, kebijakan file, retensi, dan alur persetujuan. Jangan menganggap data lokal prototipe sebagai migrasi data organisasi.

## Cakupan implementasi

Implementasi aktif berada di app/input-flow.tsx, lib/use-demo-collection.ts, app/demo-admin-preview.tsx, app/demo-workspace.tsx, dan app/witness-workspace.tsx. Komponen langkah input dibuat bersama agar pola validasi, review, tombol, dan responsivitas tetap seragam.


## Akses langsung dari Pusat Input Data

Pusat Input Data menjadi pintu masuk utama untuk memulai pengisian. Dalam mode simulasi, setiap tombol pada tujuh langkah membuka formulir tambah yang sesuai secara langsung, bukan sekadar membuka halaman modul. Sesudah formulir ditutup, pengguna kembali ke ruang modul terkait tanpa kehilangan data lain yang sudah tersimpan.

Form Organisasi memiliki tiga tahap terpisah:
1. Jenis unit dan biro induk (bila jenisnya Bagian).
2. Nama unit.
3. Ringkasan pemeriksaan sebelum penambahan.

Seluruh alur tetap memakai data simulasi lokal. Tidak ada perubahan schema, Supabase, RLS, autentikasi, atau data produksi.
