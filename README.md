# Personal AI WhatsApp Bot & Dashboard

Proyek ini adalah Asisten AI Pribadi di WhatsApp yang terintegrasi dengan Dashboard Next.js untuk melihat riwayat pesan dan mengatur gaya bahasa (kepribadian) AI.

## 🚀 Panduan Deployment di VPS (menggunakan Docker)

Berikut adalah panduan lengkap dari awal sampai aplikasi online 24 jam di VPS Anda.

### 1. Masuk ke VPS & Ambil Kode
Buka terminal dan masuk ke VPS via SSH, lalu clone repository ini:
```bash
git clone https://github.com/taufik-hdyt25/wa-chat-bot.git
cd wa-chat-bot
```

### 2. Buat File Konfigurasi Rahasia (`.env`)
Karena API Key bersifat rahasia dan tidak di-upload ke GitHub, Anda wajib membuat filenya secara manual:
```bash
cd whatsapp-bot
nano .env
```
Isi dengan teks berikut (ganti dengan API Key Groq Anda):
```env
AI_API_KEY="ISI_DENGAN_API_KEY_GROQ_ANDA"
```
*(Tekan `Ctrl+X`, lalu `Y`, lalu `Enter` untuk menyimpan).*

Kembali ke folder utama:
```bash
cd ..
```

### 3. Nyalakan Bot & Dashboard (Docker)
Jalankan perintah ini untuk menginstall dan menghidupkan semuanya di latar belakang (*background*):
```bash
docker compose up -d --build
```

### 4. Login WhatsApp (Scan Barcode)
Karena ini adalah perangkat baru bagi WhatsApp, Anda harus melakukan scan barcode satu kali saja:
```bash
docker logs wa-bot -f
```
- Silakan scan barcode yang muncul di layar terminal menggunakan HP Anda (seperti login WhatsApp Web).
- Jika sudah muncul tulisan `connected to WA`, tekan **`Ctrl + C`** untuk keluar dari log.
- Bot akan tetap menyala 24 jam non-stop!

### 5. Akses Dashboard
Buka browser di laptop atau HP Anda, lalu ketikkan:
**`http://<IP_VPS_ANDA>:3333`**

Di Dashboard ini Anda bisa:
- Melihat daftar kontak yang pernah nge-chat.
- Membaca riwayat percakapan.
- Mengubah kepribadian AI (Menu *Settings*).

---

## Direktori kontak

`/contacts` khusus buku kontak: query hanya mengambil identitas/foto (tanpa pesan atau hitungan chat), daftar alfabetis dengan grup A–Z/#, pencarian nama/nomor, serta aksi Tambah kontak dan Sinkron WhatsApp. Tidak ada tab chat terbaru, preview pesan, atau statistik chat; percakapan terbaru tetap di home. Mengetuk kontak membuka detail; tambah nomor yang sudah ada membuka record lama tanpa duplikasi. Sinkron menampilkan status permintaan secara jujur, loading/error inline, dan refresh daftar setelah respons. Broadcast tetap dapat diakses dari menu navigasi bersama.

## Riwayat chat bertahap

Detail kontak mengambil 30 pesan terbaru (plus satu row untuk mendeteksi halaman berikutnya), bukan seluruh relasi pesan. Cursor memakai `(timestamp, id)` agar urutan stabil saat timestamp sama dan tetap scoped ke kontak. `GET /api/contacts/:id/messages?before=...` memerlukan sesi, memvalidasi cursor, dan mengembalikan maksimal 30 pesan dengan `Cache-Control: no-store`.

Area chat adalah scroll container tersendiri setinggi viewport dinamis; flex reverse menempatkan pesan terbaru di bawah sejak layout awal tanpa animasi `scrollIntoView`. Riwayat lama hanya di-fetch setelah scroll/gestur ke atas atau tombol Muat pesan sebelumnya. Prepend mempertahankan anchor pesan yang sedang dibaca. Event realtime memperbarui halaman terbaru tanpa membuang halaman lama; jika sedang membaca atas, posisi tetap dipertahankan dan ada tombol Ke pesan terbaru. Request dibatalkan ketika pindah kontak; gagal fetch punya tombol coba lagi. Status unread dicari terpisah dari halaman terbaru agar pagination tidak mengubah sinkronisasi baca WhatsApp.

## Pengaturan mobile-first

`/settings` memakai kartu terpisah untuk koneksi, Auto Reply, gaya bahasa, jeda/typing, dan karakter/instruksi. Deskripsi minimal text-sm, input/select 48px, layout satu kolom di HP dan dua kolom saat cukup ruang. Label terhubung ke kontrol, preset ritme punya `aria-pressed`, dan tombol simpan sticky menghormati safe-area perangkat serta menampilkan status perubahan. Semua field lama dan nilai enum backend dipertahankan. Koneksi tetap realtime tanpa polling; putus koneksi membutuhkan konfirmasi supaya tidak tersentuh tanpa sengaja.

## Mobile UI baseline

Semua halaman aplikasi diuji pada lebar 320/360/390/430px dan tablet/desktop. Input teks/textarea/select minimal 16px di mobile untuk mencegah focus zoom iOS; komponen tombol utama minimal 44px. Dialog memakai batas tinggi `100dvh` dan scroll internal; judul menyisakan ruang tombol tutup. Kartu koneksi menumpuk di mobile dan QR menyesuaikan lebar. Daftar kontak/broadcast/lampiran membatasi teks panjang pada area flex yang `min-width:0`. Jangan menutup overflow horizontal global untuk menutupi layout rusak. Baseline regression: `npm test` di dashboard.

## Status koneksi realtime

Halaman pengaturan berlangganan WebSocket scope `connection` melalui tiket sesi 60 detik. Server langsung mengirim snapshot terbaru saat handshake, lalu push perubahan connect/disconnect/QR dari event Baileys. Tidak ada GET `/api/status` berkala atau fallback polling. Reconnect memakai exponential backoff, mengambil tiket baru dan snapshot ulang; status lama/QR dibersihkan jika transport terputus. QR hanya dikirim ke subscriber scope koneksi, bukan inbox/kontak. Endpoint GET status tetap tersedia untuk health check/manual, bukan timer UI.

## Auto Reply: default aman & kontrol kontak

- Sakelar umum default **OFF** pada konfigurasi bawaan. File hilang/rusak atau nilai selain boolean `true` juga dianggap OFF; pengaktifan berikutnya harus eksplisit dari pengguna, bukan otomatis saat startup.
- Header detail menyediakan switch **Auto Reply kontak** tanpa menambah baris header terpisah. Switch menyimpan opt-in boolean eksplisit `autoReplyOptIn` dan `aiMode` (`manual` saat OFF, `auto_reply` saat ON), tanpa mengubah konfigurasi umum, relasi, atau memori. Perubahan dipush ke tab lain lewat WebSocket.
- **General ON + kontak OFF = tidak membalas. General ON + kontak ON = membalas. General OFF = semuanya dijeda**, tetapi pilihan ON kontak dipertahankan. Semua kontak lama default opt-in false saat migrasi pertama; kontak baru/manual/sinkronisasi juga default false. Migrasi berikutnya tidak mereset pilihan eksplisit.
- Pilihan target/daftar kontak lama di general dihapus dari UI dan tidak lagi memberi izin atau memblokir toggle kontak. Aktivasi per kontak hanya dari header; modal detail hanya mengatur relasi/memori.
- Bot memeriksa ulang global, opt-in/mode kontak, dan keberadaan pesan tepat sebelum mengirim draft yang sempat menunggu delay. Mematikan Auto Reply membatalkan balasan yang belum mulai dikirim; pesan yang sudah diserahkan ke WhatsApp tidak bisa ditarik kembali lewat switch.
- Halaman general memakai normalisasi fail-closed dan penyimpanan file atomik setelah profil berhasil disimpan. Mutasi pengaturan memerlukan sesi, dan endpoint internal switch kontak memerlukan shared key serta nilai boolean valid.

## Hapus chat & status WhatsApp

- Ikon hapus di home meminta konfirmasi, lalu menghapus pesan, draft terkait, dan ringkasan percakapan lokal secara transaksional. Kontak, pengaturan AI, memori AI, dan pesan di WhatsApp tidak dihapus. Chat muncul kembali saat ada pesan baru. Semua tab mendapat event WS `chat`.
- Pesan menyimpan ID WhatsApp, JID, participant, dan status receipt asli. Ikon: jam = menunggu, satu centang = server ACK, dua abu-abu = delivery ACK, dua biru = read/played receipt. Pesan lama tanpa ID/status menampilkan status tidak diketahui, bukan centang biru buatan. Status tidak turun akibat receipt terlambat; receipt satu anggota grup tidak dianggap seluruh grup sudah membaca.
- Badge belum dibaca mengikuti snapshot/delta `chats` WhatsApp, termasuk mark-unread dan membaca dari perangkat lain. Saat detail benar-benar terlihat (bukan prefetch/tab tersembunyi), dashboard meminta bot mengirim `readMessages` dan `chatModify(markRead)`. Baileys menghormati privasi receipt (`read`/`read-self`). Kegagalan/offline tidak dianggap sudah dibaca; pesan baru yang datang selama proses baca tetap belum dibaca.
- Endpoint internal chat memerlukan shared key dan tidak diproxy ke internet. Route baca di dashboard memerlukan sesi serta Origin sama. Receipt lama tidak direkonstruksi dan jumlah unread awal bergantung data sinkronisasi WhatsApp yang tersedia.
- Riwayat tidak lagi dihapus otomatis saat WhatsApp connect/disconnect; penghapusan hanya melalui aksi eksplisit pengguna.
- Skema di kedua service ditambah secara kompatibel. Bot menjalankan `dist/migrate-message-state.js` sebelum startup: migrasi additive/idempoten, tanpa drop tabel. Backup database dengan SQLite backup API sebelum deployment pertama yang mengubah skema. Jalankan migrasi satu kali menggunakan image bot baru **sebelum** mengganti dashboard lama, lalu recreate service dan verifikasi.
- Tes integrasi backend memakai database SQLite sementara dan socket tiruan, tidak mengirim pesan ke nomor sungguhan. Receipt nyata tetap bergantung WhatsApp dan setelan penerima.

## Home chat & composer

- Header aplikasi memakai satu komponen `src/components/AppHeader.tsx` di home, kontak, detail chat, broadcast, logs, dan pengaturan. Tinggi 72px, warna, padding, avatar, tombol ikon, serta menu navigasi sama; aksi khusus halaman berada di konten, sedangkan pengaturan kontak tetap di header detail. Menu tiga titik menyediakan navigasi, penanda halaman aktif, dan logout dengan dukungan keyboard.
- `/` menampilkan satu baris per kontak yang memiliki pesan, diurutkan berdasarkan waktu pesan terakhir (bukan waktu sinkronisasi kontak), dengan pencarian, preview, waktu WIB, dan tombol **Chat baru**. Dashboard statistik lama tersedia di `/logs`.
- **Chat baru** dapat memilih kontak atau membuka nomor baru (08 otomatis menjadi 628). Nomor yang sudah ada membuka kontak yang sama, termasuk alias JID lama, tanpa menambah duplikasi. Server memvalidasi sesi, nomor 7–15 digit dan nama maksimal 100 karakter.
- Input pesan memakai textarea yang tumbuh hingga 192px, lalu scroll. Enter/Shift+Enter membuat baris baru; Ctrl/⌘+Enter atau tombol kirim mengirim pesan. Pemilih emoji menyisipkan emoji di posisi kursor/seleksi. Pesan maksimal 10.000 karakter; lampiran maksimal 25 MB.
- Home berlangganan tiket WS scope `inbox` yang ditandatangani server; tiket kontak tetap terisolasi per kontak. Event hanya berisi metadata, dan home mengambil ulang daftar setelah event (tanpa polling).
- Tes composer: `cd chat-dashboard && npm test`.

## Normalisasi alamat kontak

Pengiriman memakai normalizer yang sama untuk nomor bare dan JID personal lengkap, termasuk device suffix. JID `@s.whatsapp.net` tidak boleh diklasifikasikan sebagai grup berdasarkan panjang string atau diberi suffix kedua. JID grup/LID eksplisit dipertahankan; alamat rusak/ambigu ditolak sebelum dikirim. Sinkronisasi menyimpan JID personal sebagai nomor canonical untuk mencegah duplikasi baru. Record lama yang masih menyimpan JID lengkap tetap bisa dipakai tanpa mengubah ID/riwayat kontak.

## Realtime contact detail (WebSocket)

- Halaman contact detail tidak lagi polling `latest-message`. Setelah pesan masuk, auto-reply, atau broadcast tersimpan, bot push event metadata per kontak melalui `/ws/contacts`.
- Dashboard mengeluarkan tiket HMAC 60 detik melalui `POST /api/realtime-ticket` hanya untuk sesi login dan kontak valid. Tiket dikirim melalui subprotocol WebSocket, bukan URL/log akses; isi pesan tidak dikirim lewat event.
- Set `DASHBOARD_USER` dan `DASHBOARD_PASS` yang kuat di `.env` root. Compose memakai password dashboard sebagai signing key di kedua service (`REALTIME_SECRET` pada bot). Perubahan password membutuhkan recreate kedua container. Tiket tidak bekerja jika secret kosong.
- Browser reconnect dengan exponential backoff dan refresh sekali saat tersambung kembali untuk mengambil pesan yang terlewat. Tidak ada fallback polling. Server memakai ping/pong, batas koneksi/payload, validasi Origin, dan menutup koneksi setelah 30 menit agar autentikasi diperbarui.
- Reverse proxy wajib meneruskan upgrade `/ws/contacts` ke bot port 3001, sementara HTTP dashboard tetap ke 3333. Konfigurasi production tersedia di `deploy/nginx/bot.thstudio.web.id.conf`. Setelah menyalin ke konfigurasi situs Nginx yang aktif, jalankan `nginx -t && systemctl reload nginx`.
- Akses web melalui domain reverse proxy; akses langsung port 3333 tidak menyediakan endpoint upgrade WebSocket.
- Test backend: `cd whatsapp-bot && npm test` (termasuk autentikasi WS, isolasi kontak, reset, dan socket read-only).

## 🛠️ Perintah-Perintah Penting (Cheat Sheet)

Jika sewaktu-waktu Anda perlu mengatur ulang, perbaiki, atau cek status bot, gunakan perintah di bawah ini (jalankan di folder `wa-chat-bot`):

- **Melihat status aplikasi yang berjalan:**
  ```bash
  docker compose ps
  ```
- **Melihat log bot WhatsApp (melihat chat masuk/error):**
  ```bash
  docker logs wa-bot -f
  ```
- **Melihat log Dashboard Next.js:**
  ```bash
  docker logs wa-dashboard -f
  ```
- **Mematikan seluruh bot & dashboard:**
  ```bash
  docker compose down
  ```
- **Restart (misal setelah mengubah sesuatu di kode):**
  ```bash
  docker compose restart
  ```
- **Update kode terbaru dari GitHub lalu jalankan ulang:**
  ```bash
  git pull origin main
  docker compose down
  docker compose up -d --build
  ```
