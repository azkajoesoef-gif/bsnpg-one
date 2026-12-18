# BSNPG ONE — Pemetaan Mandat Resmi ke Alur Produk

Status: acuan desain dan pengujian untuk cabang preview. Bukan peraturan organisasi atau pengesahan struktur.

## 1. Dasar kelembagaan

Acuan primer yang digunakan adalah **Hasil-Hasil Munas XI Partai Golkar Tahun 2024**, yang memuat perubahan AD/ART. Pada **AD/ART, BAB XIII, Bagian Keempat, Pasal 38**:

1. BSNPG dibentuk di tingkat DPP sebagai sarana penunjang program partai di bawah koordinasi bidang terkait.
2. Komposisi dan personalia kepengurusan BSNPG diangkat dan diberhentikan oleh DPP.
3. BSNPG berkoordinasi dengan DPD Provinsi dan DPD Kabupaten/Kota.
4. Tiga tugas BSNPG adalah:
   - rekrutmen, pelatihan, pengembangan kapasitas, dan penempatan saksi Pemilu dari kader partai;
   - pengamanan hasil perolehan suara Partai Golkar pada pemilihan legislatif, presiden/wakil presiden, gubernur/wakil gubernur, bupati/wakil bupati, dan wali kota/wakil wali kota;
   - membuat sistem kontrol digital atas hasil perolehan suara pada jenis pemilihan tersebut.
5. Pasal 38 ayat (5) menyatakan pengaturan lebih lanjut dilakukan melalui Peraturan Organisasi.

**Batas dokumentasi:** naskah Peraturan Organisasi pelaksana Pasal 38 belum tersedia dalam sumber resmi yang diverifikasi untuk pekerjaan ini. Karena itu, aplikasi tidak boleh mengarang kewenangan rinci tiap jabatan, jenjang persetujuan, atau komposisi pengurus berdasarkan sumber sekunder. Jika PO resmi tersedia, petakan lagi sebelum menetapkan hak akses dan disposisi.

## 2. Batas dengan fungsi Bapilu

AD/ART Pasal 37 memuat tugas Badan Pemenangan Pemilu (Bapilu), antara lain strategi pemenangan, pengelolaan kampanye, evaluasi regulasi Pemilu, pemetaan wilayah potensial, pemutakhiran data pemilih, dan kajian perilaku pemilih.

Hal-hal tersebut **tidak otomatis menjadi fungsi BSNPG**. BSNPG ONE difokuskan pada tata kelola saksi, pelatihan/kapasitas, penempatan saksi, pengamanan hasil, dan kontrol digital. Fitur yang berorientasi pada profil atau segmentasi pemilih tidak dimasukkan ke alur inti BSNPG ONE hanya karena muncul di pasal Bapilu.

## 3. Pemetaan mandat ke modul BSNPG ONE

| Mandat Pasal 38 | Proses operasional | Modul yang mendukung | Bukti/keluaran yang perlu dicatat |
|---|---|---|---|
| Rekrutmen saksi | Pendaftaran, pemeriksaan identitas/kontak, status verifikasi | Pengelolaan Saksi, Pusat Input Data | Profil saksi, status verifikasi, catatan perubahan |
| Pelatihan dan pengembangan kapasitas | Katalog pelatihan, pendaftaran peserta, kehadiran, evaluasi | BSNPG Academy, Personel | Program, peserta, kehadiran, hasil evaluasi, riwayat |
| Penempatan saksi | Penetapan wilayah/TPS, saksi, koordinator, kesiapan | Pengelolaan Saksi, Pengamanan Suara, Portal Saksi | Relasi saksi–TPS, penanggung jawab, status penugasan |
| Pengamanan hasil suara | Penerimaan catatan hasil dengan referensi sumber, pemeriksaan konsistensi, tinjauan internal | Pengamanan Suara, Laporan | Data per TPS, sumber dokumen, validasi aritmetika, status pemeriksaan, jejak audit |
| Sistem kontrol digital | Rekap lintas TPS/wilayah/periode dan pemantauan status | Command Center, Pengamanan Suara, Pusat Laporan | Ringkasan status yang dapat ditelusuri ke record dan sumbernya |
| Koordinasi antartingkat | Penugasan, kegiatan, laporan, dan tindak lanjut yang dapat ditelusuri per unit/wilayah | Organisasi, Kegiatan, Laporan, Dokumen | Unit pemilik, penanggung jawab, laporan terkait, metadata dokumen, riwayat |

## 4. Urutan kerja operasional yang dipakai di produk

1. **Persiapan periode:** tetapkan konteks jenis pemilihan dan periode kerja serta master wilayah/TPS yang diperlukan.
2. **Rekrutmen:** catat calon saksi dengan status awal yang jelas; data yang belum diverifikasi tidak boleh dianggap siap ditugaskan.
3. **Pembekalan:** hubungkan peserta dengan program Academy, catat kehadiran, dan evaluasi secara terpisah.
4. **Verifikasi dan penempatan:** lakukan pemeriksaan, tentukan TPS dan koordinator, lalu catat perubahan status penugasan.
5. **Pelaksanaan lapangan:** Portal Saksi memfasilitasi checklist dan check-in. Check-in hanya bukti kehadiran, bukan bukti bahwa hasil suara sudah benar atau laporan sudah diverifikasi.
6. **Penerimaan hasil:** setiap catatan hasil harus memiliki sumber/referensi, konteks TPS, dan pemeriksaan konsistensi sebelum ditinjau internal.
7. **Pemantauan dan pelaporan:** Command Center merangkum status, laporan, dan jejak aktivitas. Angka simulasi tidak boleh ditampilkan sebagai hasil resmi atau data aktual.

## 5. Aturan produk dan integritas data

- **Pertahankan struktur organisasi DKI yang sudah ditetapkan pada proyek.** Fitur konteks unit hanya menampilkan tanggung jawab, personel, kegiatan, laporan, Academy, dan dokumen yang terkait; bukan membentuk struktur baru.
- Pisahkan empat status yang berbeda: status personel/saksi, status penempatan, status kehadiran lapangan, dan status laporan/hasil. Jangan menyimpulkan salah satunya dari yang lain.
- Hubungan laporan ke unit ditelusuri melalui kegiatan yang mempunyai unit pemilik. Metadata dokumen dapat ditautkan ke unit, kegiatan, dan laporan.
- Jika nama biro berubah dalam konfigurasi simulasi, riwayat perubahan dipakai untuk mempertahankan pembacaan relasi lama. Ini adalah mekanisme kompatibilitas preview, bukan identitas unit permanen untuk skema produksi.
- Semua perubahan pada mode preview adalah **simulasi lokal browser**. Tidak ada klaim sinkronisasi antardevais, tidak ada perubahan Supabase, dan konten file dokumen belum diunggah.
- Data saksi/TPS, hasil, koordinat, dan dokumen contoh harus selalu dilabeli simulasi. Jangan memasukkan data pribadi nyata atau menyajikan angka demo sebagai hasil pemilu resmi.
- Sistem berfungsi sebagai alat bantu administrasi dan kontrol internal; tidak menggantikan kewenangan KPU/Bawaslu, formulir resmi, atau prosedur keberatan menurut peraturan Pemilu.

## 6. Status fitur pada cabang preview

- Pengelolaan Saksi, Portal Saksi, Academy, Pengamanan Suara, Command Center, Kegiatan, Laporan, dan Dokumen sudah memiliki alur simulasi lintas-modul.
- Detail Organisasi kini menampilkan konteks kerja per biro: kegiatan yang dimiliki, partisipasi personel di Academy, laporan yang tertaut ke kegiatan unit, dan metadata dokumen terkait.
- Relasi kegiatan–laporan–dokumen menggunakan ID record pada data demo; relasi unit untuk kegiatan/dokumen saat ini masih menggunakan nama unit karena identitas unit permanen belum dibangun pada backend.
- Integrasi database, sinkronisasi lintas perangkat, akses berbasis jabatan, dan penyimpanan konten dokumen tetap menjadi tahap tersendiri setelah workflow disetujui. Jangan mengaktifkannya dengan mengubah skema atau kebijakan Supabase pada tahap ini.

## 7. Referensi yang diverifikasi

1. **Partai Golkar, Hasil-Hasil Munas XI Partai Golkar Tahun 2024**, diterbitkan Februari 2025, AD/ART BAB XIII Pasal 37–38, khususnya Pasal 38 ayat (1)–(5). Naskah PDF: https://dpppartaigolkarofficial.com/wp-content/uploads/2025/10/Hasil-MUNAS-XI-Partai-GOLKAR-Fix.pdf
2. **Partai Golkar, “Badan Saksi Nasional Partai Golkar Fokus Kerja Pemenangan Pilkada 2024”**, 16 Agustus 2024. Artikel ini menerangkan pelaksanaan rekrutmen, pendidikan, pengelolaan saksi, dan pengawalan suara: https://www.partaigolkar.com/badan-saksi-nasional-partai-golkar-fokus-kerja-pemenangan-pilkada-2024/

