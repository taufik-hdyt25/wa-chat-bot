# Riset Awal & Rencana MVP: Asisten WhatsApp AI untuk UMKM

**Status:** Hipotesis produk—belum divalidasi melalui wawancara pelanggan atau riset pasar primer di Indonesia.

## Ringkasan

Bangun fitur opsional untuk membantu penjual online Indonesia membalas pertanyaan pelanggan WhatsApp lebih cepat. Produk tidak langsung mengirim jawaban AI secara otomatis: bot membuat **draft**, pemilik meninjau dan mengirimnya. Pendekatan ini memanfaatkan fondasi proyek `wa-chat-bot` yang sudah menyimpan percakapan dan membuat AI draft.

## Masalah yang hendak diuji

- Pemilik usaha menghabiskan waktu menjawab pertanyaan berulang (stok, harga, ongkir, jam operasional).
- Respons lambat berpotensi membuat calon pembeli batal.
- Jawaban AI yang keliru tentang harga, stok, atau janji transaksi berisiko merugikan usaha.

Ini adalah hipotesis untuk diuji, bukan klaim bahwa semua UMKM mengalami masalah yang sama.

## Target awal

Penjual online kecil yang menerima pertanyaan produk berulang melalui WhatsApp dan pemiliknya sendiri menangani chat. Mulai dari satu kelompok penjual dan katalog sederhana; jangan menyasar semua jenis UMKM sekaligus.

## MVP yang disarankan

1. Pemilik mengisi profil usaha, katalog/FAQ, gaya bahasa, dan aturan respons.
2. Pesan pelanggan masuk; AI menyarankan balasan berdasarkan percakapan dan informasi usaha.
3. Draft tampil di dashboard; pemilik bisa edit, kirim, atau abaikan.
4. Tandai pertanyaan yang tak diketahui agar AI tidak mengarang harga, stok, ongkir, atau kebijakan.
5. Catat status draft dan tindakan pemilik untuk evaluasi kualitas.

**Batas keselamatan:** jangan aktifkan auto-send untuk MVP. Jangan membuat klaim stok/harga/pengiriman tanpa sumber data pemilik. Batasi akses dashboard dengan autentikasi dan jangan gunakan isi percakapan pelanggan untuk tujuan lain tanpa dasar/persetujuan yang sesuai.

## Rencana validasi dan eksekusi

### Tahap 1 — Validasi masalah (3–5 hari)
- Wawancarai 8–12 penjual online dari satu niche.
- Tanyakan volume chat harian, pertanyaan berulang, waktu respons, proses saat ini, serta kesediaan mencoba draft AI.
- Jangan hanya meminta opini; minta contoh alur kerja dan ukur waktu yang benar-benar terpakai.
- Lanjut jika setidaknya 5 responden mengonfirmasi masalah berulang dan 3 bersedia menguji prototipe.

### Tahap 2 — Pilot concierge (1 minggu)
- Uji dengan 3–5 usaha; pemilik tetap menyetujui setiap pesan.
- Kumpulkan FAQ/katalog dari tiap usaha dengan persetujuan eksplisit.
- Ukur waktu sampai draft, persentase draft yang dipakai setelah diedit, tingkat koreksi fakta, dan kepuasan pemilik.

### Tahap 3 — MVP terkontrol (1–2 minggu)
- Rapikan formulir profil usaha/FAQ dan pengalaman review draft di dashboard.
- Tambahkan status “perlu info” jika sumber jawaban tidak tersedia.
- Uji validasi input, otorisasi per usaha, pemisahan data antar pelanggan, penanganan error provider AI, serta logging tanpa membocorkan isi sensitif.
- Lakukan deploy bertahap setelah pengujian dan verifikasi kesehatan layanan.

## Metrik keputusan

- Waktu median dari pesan masuk sampai draft siap.
- Proporsi draft yang dipakai (dikirim setelah review) dan besarnya edit.
- Kesalahan fakta/halusinasi yang ditemukan per 100 draft.
- Waktu kerja pemilik yang dihemat menurut pengukuran pilot.
- Retensi penggunaan mingguan dan kesediaan membayar setelah masa uji.

Jangan memperluas otomatisasi jika terjadi kesalahan fakta material; perbaiki sumber data dan instruksi terlebih dahulu.

## Risiko dan mitigasi

- **Informasi salah/kedaluwarsa:** sumber FAQ/katalog milik usaha, tanggal pembaruan, dan fallback untuk tidak menjawab.
- **Pesan terkirim tanpa izin:** review manual; tidak ada auto-send pada MVP.
- **Privasi pelanggan:** minimisasi data, kontrol akses, retensi terbatas, dan transparansi kepada pemilik usaha.
- **Biaya AI dan ketergantungan provider:** ukur biaya per draft dan siapkan batas pemakaian.
- **Kesesuaian pasar belum terbukti:** wawancara dan pilot lebih dulu; jangan menganggap tren global membuktikan permintaan lokal.

## Keputusan saat ini

Rencana ini ditambahkan sebagai dokumen hipotesis dan langkah validasi. Belum ada fitur produk yang diubah, build, deploy, atau klaim bahwa pasar Indonesia telah tervalidasi.
