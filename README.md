# FAMS — Faculty Asset Management System

FAMS adalah aplikasi web untuk mengelola aset/fasilitas fakultas dan seluruh proses operasionalnya: peminjaman, persetujuan, serah terima berbasis QR, pengembalian, pemeriksaan kondisi, pengaduan kerusakan, pemeliharaan, notifikasi, laporan, serta konten landing page.

Backend web dibangun dengan **Next.js (App Router)** dan **MongoDB** — bukan Laravel/MySQL. Repository ini juga memuat dokumentasi pendamping (manual book, user guide, panduan per peran) dan aset statis aplikasi.

README ini mendeskripsikan aplikasi yang ada di repository saat ini.

---

## Daftar Isi

- [Teknologi](#teknologi)
- [Persyaratan](#persyaratan)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Konfigurasi environment](#konfigurasi-environment)
- [Menyiapkan Google OAuth](#menyiapkan-google-oauth)
- [Role dan hak akses](#role-dan-hak-akses)
- [Halaman dan route](#halaman-dan-route)
- [Alur kerja aplikasi](#alur-kerja-aplikasi)
- [Fitur aplikasi](#fitur-aplikasi)
- [API](#api)
- [Cron dan pengingat keterlambatan](#cron-dan-pengingat-keterlambatan)
- [Data dan batasan penting](#data-dan-batasan-penting)
- [Deployment](#deployment)
- [Perintah dan validasi](#perintah-dan-validasi)
- [Struktur proyek](#struktur-proyek)
- [Dokumentasi pendamping](#dokumentasi-pendamping)

---

## Teknologi

- **Node.js 22+** (sesuai `engines` pada `package.json`).
- **Next.js 16** (App Router), **React 19**, **TypeScript 5.7**.
- **Tailwind CSS 4** (`@tailwindcss/postcss`), `clsx`, `tailwind-merge`.
- **MongoDB Node.js Driver 6** — database default bernama `FAMS`.
- **Nodemailer** untuk email reset password dan verifikasi email.
- **Cloudinary** untuk penyimpanan foto persisten (aset, profil, konten) di folder `fams/assets`.
- **qrcode** untuk pembuatan QR aset/peminjaman, **@zxing/browser** untuk pemindaian QR di browser.
- **lucide-react** untuk ikon, **fflate** untuk kompresi arsip/ekspor data.
- **API Route Handlers Next.js** (`app/api/`) untuk autentikasi dan seluruh data aplikasi.
- **GitHub Actions** (`.github/workflows/tests.yml`) menjalankan `npm ci`, `npm run types:check`, dan `npm run build` pada push ke `main` dan pull request.

---

## Persyaratan

1. Node.js 22 atau lebih baru.
2. MongoDB lokal (`mongodb://localhost:27017`) atau MongoDB Atlas yang dapat dijangkau.
3. Akun Google Cloud OAuth 2.0 (opsional, untuk login/daftar dengan Google).
4. Akun Cloudinary (wajib untuk upload foto terkelola).
5. SMTP yang valid (untuk reset password dan verifikasi email).

---

## Menjalankan secara lokal

1. Pasang Node.js 22+ dan jalankan MongoDB lokal atau siapkan MongoDB Atlas.
2. Salin `.env.example` menjadi `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Buat rahasia sesi acak dan isi `SESSION_SECRET` minimal 32 karakter (serta `CRON_SECRET`):

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Periksa dan sesuaikan seluruh konfigurasi di `.env.local`.
5. Instal dependensi dan jalankan:

   ```powershell
   npm install
   npm run dev
   ```

6. Buka `http://localhost:3000`.

### Login pertama

- Pendaftaran publik selalu membuat akun berperan **`peminjam`**. Peran tidak dapat dipilih melalui pendaftaran.
- Akun **`admin`** dan **`pengelola`** harus disiapkan oleh administrator melalui pengelolaan pengguna atau proses seed/manual yang sesuai.
- Proyek **tidak menyediakan kredensial demo baku**. Jangan commit `.env.local` atau kredensial apa pun.

### Seed data contoh (development)

Saat daftar aset kosong, sistem dapat mengisi otomatis data contoh (11 aset Barang dan 6 aset Ruangan dengan jumlah unit bervariasi) melalui endpoint admin (`/api/admin/assets/seed-demo`) dan halaman setting. Fitur ini khusus development; foto aset hasil seed kosong.

---

## Konfigurasi environment

| Variabel | Wajib | Kegunaan |
|---|---|---|
| `MONGODB_URI` | Ya | URI koneksi MongoDB yang dapat dijangkau dari lingkungan aplikasi. |
| `MONGODB_DB` | Tidak | Nama database; default `FAMS`. |
| `SESSION_SECRET` | Ya | Rahasia acak minimal 32 karakter untuk menandatangani cookie sesi (`fams_session`, `HttpOnly`, masa berlaku 7 hari). |
| `CRON_SECRET` | Produksi | Rahasia `Bearer` untuk mengautentikasi pemanggilan `/api/cron/overdue-reminders`. Wajib di produksi. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional | Kredensial OAuth 2.0 Google untuk login dan pendaftaran Google. |
| `GOOGLE_REDIRECT_URI` | Opsional | URI callback OAuth persis seperti yang didaftarkan di Google Cloud, mis. `http://localhost:3000/api/auth/google/callback`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Upload foto | Kredensial Cloudinary untuk upload/hapus foto aset, profil, dan konten. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Reset password | Konfigurasi SMTP untuk email reset password dan verifikasi email. |
| `NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL` | Opsional | Mengubah tautan installer desktop Windows (`.EXE` 64-bit) pada landing page. |

Catatan:

- Gmail SMTP membutuhkan **Verifikasi 2 Langkah** dan **App Password**. Contoh konfigurasi ada di `.env.example`.
- Upload foto terkelola memerlukan Cloudinary; tanpa konfigurasi ini upload akan gagal.
- Jika `SMTP_*` tidak valid, reset password tidak akan terkirim.
- Ganti semua nilai contoh sebelum menjalankan atau deploy. Jangan commit `.env`, `.env.local`, atau kredensial.
- Jangan pernah menaruh `GOOGLE_CLIENT_SECRET` atau `CLOUDINARY_API_SECRET` di variabel `NEXT_PUBLIC_*` maupun di source code.

---

## Menyiapkan Google OAuth

1. Di Google Cloud Console, buat/pilih project, konfigurasi **OAuth consent screen**, lalu buat OAuth client tipe **Web application**.
2. Tambahkan origin aplikasi pada **Authorized JavaScript origins** (lokal: `http://localhost:3000`).
3. Tambahkan URI callback pada **Authorized redirect URIs**: `http://localhost:3000/api/auth/google/callback`.
4. Isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `GOOGLE_REDIRECT_URI` di `.env.local`. Pada deployment, set variabel yang sama dan gunakan callback HTTPS di domain aktif.
5. Mulai ulang aplikasi. Tombol **Lanjutkan dengan Google** / **Daftar dengan Google** akan menampilkan pemilih akun Google.
6. Email terverifikasi yang belum terdaftar otomatis dibuat sebagai akun `peminjam`; pengguna baru perlu melengkapi nomor handphone dan data peminjam sebelum mengajukan peminjaman.

---

## Role dan hak akses

Semua halaman dashboard memerlukan sesi aktif. Pengguna tanpa sesi diarahkan ke `/login`. Hak akses diperiksa di server (`app/[[...segments]]/page.tsx`) menggunakan `canAccessDashboardPath`, dan navigasi sidebar disaring dengan `filterDashboardMenu` (`resources/js/lib/dashboard-access.ts`). Akses API juga bergantung pada autentikasi dan pemeriksaan pada masing-masing endpoint.

| Role | Akses utama |
|---|---|
| **`admin`** | Seluruh halaman dashboard: manajemen pengguna, fakultas, prodi, organisasi, aset, peminjaman/persetujuan, pengembalian/pemeriksaan, pengaduan, pemeliharaan, laporan (termasuk laporan pengguna & organisasi), log aktivitas, notifikasi, serta pengelolaan konten landing page (artikel, FAQ, testimoni, subscriber, pesan kontak). |
| **`pengelola`** | Operasional aset: katalog & data aset, kalender peminjaman, persetujuan, pemindaian QR, pemeriksaan pengembalian, pengaduan, pemeliharaan, laporan (aset/peminjaman/pengembalian/kerusakan/pemeliharaan), notifikasi, artikel, dan profil. Tidak dapat membuka manajemen pengguna, log aktivitas, laporan pengguna/organisasi, pesan kontak, atau konten landing page. |
| **`peminjam`** | Dashboard & overview, artikel, katalog aset, data & kalender peminjaman, testimoni pengembalian, pengaduan & riwayatnya, notifikasi, panduan, dan profil. |

Aturan khusus:

- `/dashboard/peminjaman` adalah halaman pengajuan untuk **peminjam**; `admin` dan `pengelola` yang membukanya diarahkan ke `/dashboard/peminjaman/persetujuan`.
- Testimoni pengembalian (`/dashboard/pengembalian/testimoni`) hanya untuk **peminjam**.
- Pengunjung tanpa login hanya dapat mengakses halaman publik.

---

## Halaman dan route

Landing page, halaman autentikasi, halaman publik, dan dashboard menggunakan route catch-all Next.js di `app/[[...segments]]/page.tsx`. Isi halaman dipetakan di `resources/js/components/NextPage.tsx`.

### Halaman publik

- `/` — **Beranda**: hero, ringkasan aset, kalender peminjaman, pratinjau katalog, ringkasan Tentang, pratinjau artikel, FAQ, footer + langganan email, splash screen animasi FAMS.
- `/tentang` — pengenalan, unduhan aplikasi desktop Windows, fakultas UNSAP, ruang lingkup, fitur, dan diagram cara kerja FAMS.
- `/katalog` — katalog aset publik dengan pencarian, filter kategori/status, pagination, dan dialog detail aset.
- `/artikel` — artikel publik dengan pencarian, filter kategori, dialog artikel, dan pagination.
- `/kontak` — informasi pengelola dan formulir kontak (validasi, status kirim, reset).
- `/privacy` — kebijakan privasi, termasuk penggunaan data dasar Google untuk login.
- `/aset/[code]` — halaman detail aset publik yang dibuka melalui QR aset.
- `/inclusive-design`, `/responsive-design` — halaman dokumentasi/pratinjau desain.

### Halaman autentikasi

- `/login`, `/register` (tamu yang sudah login diarahkan ke `/dashboard`).
- `/forgot-password`, `/forgot-password/verify`, `/reset-password`, `/verify-email`.
- URL lama `/splash-login` langsung diarahkan ke `/login`.

### Halaman dashboard

- **Utama:** `/dashboard`, `/dashboard/overview`, `/dashboard/artikel`.
- **Aset:** `/dashboard/aset`, `/dashboard/aset/katalog`, `/dashboard/setting`.
- **Peminjaman:** `/dashboard/peminjaman`, `/dashboard/peminjaman/kalender`, `/dashboard/peminjaman/persetujuan`, `/dashboard/peminjaman/qr-scan`.
- **Pengembalian:** `/dashboard/pengembalian`, `/dashboard/pengembalian/pemeriksaan`, `/dashboard/pengembalian/testimoni`.
- **Pengaduan & pemeliharaan:** `/dashboard/pengaduan`, `/dashboard/pengaduan/riwayat`, `/dashboard/pemeliharaan`.
- **Laporan:** `/dashboard/laporan`, dan subhalaman `/aset`, `/peminjaman`, `/pengembalian`, `/kerusakan`, `/pemeliharaan`, `/pengguna`, `/organisasi`.
- **Notifikasi & aktivitas:** `/dashboard/notifikasi`, `/dashboard/log-aktivitas`.
- **Pengguna & akademik:** `/dashboard/pengguna`, `/dashboard/pengguna/organisasi`, `/dashboard/pengguna/fakultas`, `/dashboard/pengguna/prodi`.
- **Pengaturan:** `/dashboard/pengaturan`, `/dashboard/pengaturan/profil`, `/dashboard/pengaturan/pesan-kontak`, `/dashboard/pengaturan/artikel`, `/dashboard/pengaturan/faq`, `/dashboard/pengaturan/testimoni`, `/dashboard/pengaturan/subscriber`.

Route lama yang diarahkan otomatis:

- `/dashboard/peminjaman/pengajuan` → `/dashboard/peminjaman`.
- `/dashboard/pemeliharaan/jadwal` → `/dashboard/pemeliharaan`.
- `/splash-login` → `/login`.

### Manualbook halaman publik

Bagian ini merangkum perilaku halaman publik sesuai implementasi saat ini.

#### Navbar, mode tema, dan kontrol global

- Navbar menempel di atas layar; latar dan bayangannya berubah setelah halaman digulir dan tautan aktif diberi penanda. Logo FAMS kembali ke Beranda.
- Tautan **Beranda** → `/#beranda`, **Tentang** → bagian pengenalan Beranda (halaman lengkap di `/tentang`), **Katalog Aset** → `/katalog#aset`, **Artikel** → `/artikel#artikel`, **Kontak** → `/kontak`.
- Desktop: tautan berjajar. Tablet: navigasi pindah baris di bawah logo/aksi dan tautan yang tidak muat masuk menu **Lainnya**. Ponsel: tombol menu membuka panel berisi tautan, akses akun atau tombol login/pengajuan, dan kontrol sesuai status login; panel dapat ditutup dengan tombol tutup, klik di luar, Escape, atau setelah tautan dipilih.
- Pengunjung tanpa sesi melihat **Ajukan Peminjaman** (login dengan tujuan kembali ke formulir peminjaman) dan **Masuk**. Pengguna login melihat menu akun (desktop: dashboard, pintasan sesuai peran, profil, keluar; ponsel: kartu akun, dashboard, keluar).
- Ikon bulan/matahari mengganti mode gelap/terang dan pilihan tema disimpan di browser (`ThemeProvider`/`theme-preference`).
- Tombol pesan mengambang di kanan bawah membuka pilihan WhatsApp **081292731092**, Instagram **@fti.unsap**, dan situs **fti.unsap.ac.id**. Setelah halaman digulir, tombol kembali ke atas muncul di kiri bawah.
- Splash screen Beranda menampilkan animasi huruf F-A-M-S lalu menghilang otomatis; mengikuti preferensi pengurangan gerak dan tidak muncul di halaman publik lain.

#### Beranda — `/`

- Hero mengenalkan FAMS sebagai sistem pengelolaan aset/fasilitas, peminjaman, kondisi, dan pengembalian. Judul berganti di antara pesan pengelolaan aset. **Jelajahi FAMS** menuju `#fitur`; uraian fitur lengkap ada di `/tentang#fitur`. **Tentang FAMS** menggulir ke ringkasan Tentang. Label 01–03 menjelaskan fokus data terpusat, peminjaman terorganisir, dan pemantauan kondisi — bukan angka inventaris aktual. Garis di tepi atas menunjukkan progres gulir.
- **Ringkasan Aset** menampilkan Total Aset, Dipinjam, Perlu Diperiksa, dan Maintenance berdasarkan data aset publik (`/api/public/assets`). Saat menunggu, kartu menunjukkan status memuat; bila gagal, halaman menjelaskan data tidak tersedia dan menyarankan memuat ulang.
- **Kalender Peminjaman** memuat jadwal peminjaman dan maintenance; ringkasan menghitung jadwal pada bulan yang ditampilkan. Tombol sebelumnya/berikutnya mengubah bulan/tahun; **Hari ini** kembali ke periode sekarang. Pilih tanggal untuk melihat jadwal yang mencakup hari tersebut. Penanda membedakan tanggal pilihan, hari ini, peminjaman, permintaan menunggu persetujuan, dan maintenance. Panel detail menampilkan jadwal tanggal terpilih; daftar peminjaman dapat dipaginasi.
- **Pratinjau katalog** memperlihatkan sebagian aset dan kartu detail; **Buka katalog lengkap** menuju `/katalog`.
- **Ringkasan Tentang dan alur kerja** menerangkan urutan mencari/memilih aset, mengajukan pinjaman, menunggu persetujuan pengelola, lalu menggunakan dan mengembalikan aset. Pengajuan sungguhan tetap memerlukan login dan keputusan pengelola.
- **Pratinjau artikel** menampilkan hingga tiga artikel; kartu membuka konten artikel dan **Lihat semua artikel** membuka `/artikel`.
- **FAQ** menampilkan pertanyaan dan jawaban yang dapat dibuka/tutup; **Hubungi kami** menuju `/kontak`.

#### Tentang — `/tentang`

- Urutan bagian: pengenalan dan alur aset; aplikasi desktop; fakultas UNSAP; ruang lingkup; fitur FAMS; cara kerja.
- Bagian pembuka menjelaskan koordinasi pengelolaan aset, peminjaman, pengembalian, dan pemeliharaan. **Pelajari alur kerja** menuju bagian proses.
- Bagian desktop menyediakan **Unduh Installer Windows** untuk installer `.EXE` Windows 64-bit. URL unduhan dapat dikonfigurasi (`NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL`); unduhan tidak berfungsi jika URL belum diatur.
- Bagian fakultas menampilkan fakultas aktif dari data aplikasi dan tautan ke situs UNSAP. Ruang lingkup mencakup pemanfaatan pada Fakultas Teknologi Informasi, termasuk program studi Informatika dan Sistem Informasi.
- Kartu fitur menerangkan **Manajemen Aset**, **Peminjaman Terstruktur**, **Pengembalian**, **Perawatan Aset**, dan **Laporan Pengelolaan**. Diagram **Cara Kerja** menjabarkan pencarian sampai pengembalian dan menyediakan navigasi antar langkah; kebijakan dan SOP pengelola tetap menjadi acuan pelaksanaan.

#### Katalog Aset — `/katalog#aset`

- Hero menjelaskan pencarian fasilitas menurut nama, kategori, lokasi, dan ketersediaan. **Lihat daftar aset** menggulir ke daftar; **Cara peminjaman** membuka alur di `/tentang#cara-kerja`.
- **Cari dan Filter Aset** mencari nama, kode, atau lokasi. **Filter Katalog Aset** menyaring kategori dan status ketersediaan; kategori diambil dari data katalog. Jumlah hasil menunjukkan jumlah aset yang tampil dibanding seluruh hasil cocok.
- Kartu aset membuka dialog rincian (status/kondisi, lokasi, foto). Pagination menavigasi daftar dan **Hapus semua filter** mengembalikan pencarian, kategori, dan status ke nilai awal. Halaman membedakan status memuat, error, katalog kosong, dan hasil yang tidak cocok dengan filter.
- Ajakan di bawah katalog mengarahkan peminjam yang sudah login ke formulir; pengunjung tanpa sesi diminta login terlebih dahulu. Admin mendapat pintasan ke dashboard untuk memantau aset.

#### Artikel — `/artikel#artikel`

- Hero menawarkan panduan praktis dan wawasan tentang inventaris, peminjaman, pemeliharaan, dan fasilitas. **Jelajahi artikel** menuju daftar; **Kenali fitur FAMS** membuka fitur di `/tentang#fitur`.
- Kolom pencarian mencocokkan judul, kategori, ringkasan, isi, dan tag. Filter kategori hanya menampilkan kategori yang ada pada artikel yang dimuat; **Hapus filter** membersihkan pencarian dan memilih semua kategori.
- Kartu membuka artikel lengkap dalam dialog. Daftar penuh menampilkan hingga sembilan artikel per halaman dan memakai pagination bila perlu; Beranda hanya menampilkan maksimal tiga. Pesan berbeda ditampilkan saat memuat, gagal memuat, belum ada artikel, atau hasil filter kosong.

#### Kontak — `/kontak`

- Hero menjelaskan halaman menerima pertanyaan, kendala, dan masukan. **Kirim pertanyaan** menuju formulir; **Lihat alur layanan** membuka `/tentang#cara-kerja`. Ilustrasi percakapan di hero adalah contoh penggunaan formulir, bukan chat dukungan live.
- Panel informasi menunjukkan pengelola FAMS, email, dan lokasi. Email resmi belum ditetapkan dan lokasi masih disebut umum sebagai fakultas/institusi terkait.
- Formulir wajib diisi: nama (3–100 karakter), email valid (maks. 150 karakter), kategori (**Informasi Umum**, **Peminjaman Aset**, **Pengembalian Aset**, **Ketersediaan Aset**, **Kondisi dan Kerusakan Aset**, **Maintenance**, atau **Lainnya**), subjek (3–150 karakter), dan pesan (10–1.000 karakter). Penghitung karakter ditampilkan untuk pesan.
- **Kirim Pertanyaan** mengirim data ke aplikasi dan menampilkan status proses. Jika berhasil, konfirmasi menyatakan pesan masuk ke pengelola dan dapat dipantau di menu **Pesan Kontak**; **Kirim pertanyaan lainnya** membuka formulir kosong lagi. **Reset** menghapus isian. Bila terjadi kesalahan, pesan ditampilkan agar pengguna dapat mencoba kembali.

#### Footer dan pembaruan email

- Formulir **Ikuti pembaruan FAMS**: masukkan email valid, centang persetujuan menerima informasi, lalu tekan **Berlangganan**; tombol aktif setelah persetujuan diberikan. Hasil pendaftaran atau error ditampilkan dan isian berhasil dikosongkan. Pendaftaran subscriber tersimpan, tetapi tidak dengan sendirinya mengaktifkan pengiriman newsletter otomatis.
- Footer memuat logo/nama dan kepanjangan FAMS, deskripsi sistem, identitas **Kelompok Noventra · Informatika 5A**, grup tautan **Jelajahi** (Beranda, Tentang, Katalog Aset, Artikel, Kontak, Kebijakan Privasi), dan **Informasi Kontak**. Kontak footer saat ini menyatakan bahwa kontak resmi belum ditambahkan. Baris paling bawah menampilkan tahun berjalan, FAMS/Kelompok Noventra, dan **Kembali ke beranda**.
- Data ringkasan, kalender, katalog, artikel, FAQ, fakultas, dan subscription berasal dari layanan aplikasi; konten dapat berubah atau tidak tersedia. Status publik bukan jaminan aset dapat langsung dipinjam: pengajuan dan persetujuan tetap dilakukan di sistem setelah login.

---

## Alur kerja aplikasi

### Administrator

1. **Menyiapkan data aset**: kelola nama, kode, kategori (Barang/Ruangan), lokasi, kondisi, jumlah unit, dan foto aset.
2. **Mengelola data akademik**: kelola fakultas, program studi, dan organisasi.
3. **Memantau pengguna**: tinjau akun, role, organisasi, dan afiliasi; verifikasi perubahan identitas melalui halaman Pengguna.
4. **Mendukung identifikasi aset**: gunakan QR aset untuk membuka detail publik (`/aset/[code]`) dan mencetak label aset.
5. **Memantau operasional**: pantau pengajuan/persetujuan peminjaman, pemeriksaan pengembalian, pengaduan, serta pemeliharaan.
6. **Mengelola konten dan evaluasi**: kelola artikel, FAQ, testimoni, subscriber, dan pesan kontak; gunakan laporan untuk evaluasi aset dan kegiatan operasional.

### Pengelola

1. **Memeriksa kesiapan aset**: tinjau katalog, kondisi, lokasi, dan ketersediaan. Pastikan aset rusak tidak tersedia untuk dipinjam.
2. **Memproses pengajuan**: verifikasi identitas peminjam, aset dan jumlah, tujuan, jadwal, serta dokumen. ID unit pilihan terlihat pada detail pengajuan.
3. **Memutuskan pengajuan**:
   - **Setujui**: sistem memvalidasi ulang ID unit; jika valid, status unit menjadi **Diproses Peminjam**.
   - **Tolak**: berikan catatan yang jelas kepada peminjam.
   - Selama pengajuan menunggu keputusan, unit belum dikunci dan stok belum berkurang.
4. **Menerima pengembalian**: pindai QR peminjaman yang disetujui saat menerima aset fisik. Status aset menjadi **Pemeriksaan Pengembalian**.
5. **Memeriksa kondisi setiap aset**:
   - **Baik**: aset langsung kembali menjadi **Tersedia**.
   - **Rusak Ringan/Rusak Berat**: aset langsung masuk **Maintenance**, tanpa persetujuan tambahan.
6. **Menangani pemeliharaan**: tindak lanjuti aset rusak dari pemeriksaan pengembalian di tab Pemeliharaan; tinjau pengaduan peminjam dan setujui sebelum stok berkurang serta unit masuk Maintenance; tetapkan jadwal perbaikan dan perbarui progres sampai aset siap digunakan.

### Peminjam

1. **Mencari aset**: buka katalog, gunakan pencarian atau filter, lalu periksa status, kondisi, lokasi, dan detail aset.
2. **Mengajukan peminjaman**: isi identitas, kegiatan, aset, jumlah, jadwal, dan dokumen; periksa ringkasan sebelum mengirim.
3. **Menunggu keputusan**: ID unit pilihan muncul di detail pengajuan. Selama menunggu, stok tidak berkurang dan unit tidak dikunci. Pengelola memvalidasi kembali ID unit saat memproses pengajuan.
4. **Memantau status**: lihat status dan catatan Pengelola pada menu Peminjaman. Gunakan aset setelah pengajuan disetujui.
5. **Mengembalikan aset**: kembalikan aset tepat waktu dan tunjukkan QR peminjaman yang disetujui. Pengelola memindai QR dan memeriksa kondisi; aset baik kembali tersedia, sedangkan aset rusak langsung masuk Maintenance.
6. **Melaporkan kerusakan bila perlu**: jika menemukan kerusakan sebelum pengembalian, ajukan laporan melalui menu Pengaduan. Laporan menunggu persetujuan Pengelola sebelum unit masuk Maintenance.
7. **Memberi testimoni**: kirim testimoni setelah proses peminjaman selesai.

---

## Fitur aplikasi

- **Akun dan profil:** pendaftaran peminjam, login/logout, login Google, verifikasi email, pengaturan profil dan password, sesi yang dapat dicabut, serta reset password melalui kode email (berlaku 10 menit). Password disimpan sebagai hash (scrypt); cookie sesi `HttpOnly` ditandatangani HMAC-SHA256 dengan `SESSION_SECRET`.
- **Rate limiting:** perlindungan endpoint sensitif (login, register, reset password, dsb.) melalui `rate-limit`.
- **Manajemen data:** CRUD pengguna, organisasi, fakultas, program studi, dan aset. Semua informasi barang/ruangan, jenis, lokasi, pengadaan, dan dokumentasi dimasukkan langsung pada formulir aset.
- **Identitas aset:** setiap unit memiliki ID dan kode QR unik; foto aset dan foto lokasi dapat disimpan dalam beberapa gambar.
- **Katalog dan pemrosesan QR:** katalog aset publik & dashboard, halaman detail publik `/aset/[code]`, serta pemindaian QR peminjaman saat serah terima dan penerimaan aset kembali (`/dashboard/peminjaman/qr-scan`).
- **Peminjaman dan pengembalian:** peminjaman melalui persetujuan; ketersediaan dan kalender peminjaman (`/api/borrowings/calendar`, `/api/borrowings/availability`); saat aset fisik dikembalikan, pengelola memindai QR peminjaman yang sama lalu memeriksa kondisinya. Kondisi baik langsung tersedia; kerusakan langsung masuk Maintenance.
- **Pengaduan dan pemeliharaan:** laporan kerusakan yang diajukan peminjam menunggu persetujuan sebelum masuk Maintenance; kerusakan hasil pemeriksaan pengelola saat pengembalian langsung ditangani. Jadwal perbaikan dan progres pemeliharaan tercatat.
- **Notifikasi dan log aktivitas:** notifikasi per pengguna (dengan suara notifikasi dan status baca), serta pencatatan aktivitas yang dapat dilihat sesuai role; mendukung laporan aktivitas dan retensi log.
- **Laporan:** ringkasan dan laporan aset, transaksi/peminjaman, pengembalian, kerusakan, pemeliharaan, pengguna, dan organisasi.
- **Konten landing page:** pengelolaan artikel, FAQ, testimoni, pesan kontak, dan subscriber. Pendaftaran subscriber tersimpan; pengiriman newsletter massal memerlukan integrasi tambahan.
- **Foto dan file:** upload foto profil, aset, dan konten menggunakan Cloudinary.
- **Tema terang/gelap:** preferensi tema disimpan di browser; mendukung halaman publik, autentikasi, dan dashboard.

Pengunjung tanpa login dapat melihat konten publik. Beberapa bagian landing page, seperti metrik dan katalog, menggunakan data pratinjau/demonstrasi ketika data live tidak tersedia; jangan menyajikan data contoh sebagai inventaris aktual.

---

## API

API berada di `app/api/` (Route Handlers Next.js) dan dikelompokkan berdasarkan fitur:

- **Autentikasi & profil:** `/api/auth/[action]`, `/api/auth/google`, `/api/auth/google/callback`, `/api/profile`, `/api/profile/avatar`, `/api/profile/password`.
- **Publik:** `/api/public/assets`, `/api/public/assets/[code]`, `/api/academic-catalog`.
- **Katalog & peminjaman:** `/api/catalog/assets`, `/api/borrowings`, `/api/borrowings/[id]`, `/api/borrowings/approval`, `/api/borrowings/availability`, `/api/borrowings/calendar`, `/api/borrowings/qr-scan`.
- **Pengembalian:** `/api/returns`, `/api/returns/[id]`, `/api/returns/inspection`, `/api/returns/[id]/inspection`.
- **Pengaduan:** `/api/complaints`, `/api/complaints/[id]`, `/api/complaints/available-units`.
- **Notifikasi, aktivitas, dashboard:** `/api/notifications`, `/api/notifications/[id]`, `/api/notifications/read-all`, `/api/activity-logs`, `/api/activity-logs/report`, `/api/activity-logs/retention`, `/api/dashboard/menu-counts`.
- **Landing & publik:** `/api/landing/articles`, `/api/landing/bookings`, `/api/landing/faculties`, `/api/landing/faqs`, `/api/landing/testimonials`, `/api/contact`, `/api/subscriptions`, `/api/testimonials`.
- **Admin:** `/api/admin/users`, `/api/admin/users/[id]`, `/api/admin/assets`, `/api/admin/assets/[id]`, `/api/admin/assets/clear`, `/api/admin/assets/seed-demo`, `/api/admin/asset-data-reset`, `/api/admin/academic-catalog/seed`, `/api/admin/faculties`, `/api/admin/faculties/[id]`, `/api/admin/study-programs`, `/api/admin/study-programs/[id]`, `/api/admin/organizations`, `/api/admin/organizations/[id]`, `/api/admin/contact-submissions`, `/api/admin/contact-submissions/[id]`.
- **Konten landing (admin):** `/api/admin/landing/articles`, `/api/admin/landing/articles/[id]`, `/api/admin/landing/faqs`, `/api/admin/landing/faqs/[id]`, `/api/admin/landing/faqs/settings`, `/api/admin/landing/testimonials`, `/api/admin/landing/testimonials/[id]`, `/api/admin/landing/testimonials/settings`, `/api/admin/landing/subscribers`, `/api/admin/landing/subscribers/[id]`.
- **Cron:** `/api/cron/overdue-reminders`.

Endpoint admin mengelola data dan konten; endpoint operasional menangani transaksi, pemeriksaan akses, notifikasi, serta pencatatan. Lihat route handler di `app/api/` untuk metode HTTP, skema payload, dan otorisasi setiap endpoint.

---

## Cron dan pengingat keterlambatan

- `vercel.json` menjadwalkan `/api/cron/overdue-reminders` setiap hari pukul **02:00 UTC** (09:00 WIB).
- Endpoint memerlukan header `Authorization: Bearer <CRON_SECRET>`; di produksi, `CRON_SECRET` wajib diatur (jika tidak, endpoint mengembalikan `503`). Di lingkungan non-produksi tanpa `CRON_SECRET`, endpoint dapat dipanggil tanpa autentikasi.
- Pengingat hanya dikirim melalui notifikasi dalam aplikasi selama aset masih berstatus `Dipinjam` setelah tanggal pengembalian.
- Jadwal lebih dari sekali sehari pada Vercel memerlukan paket Pro. Endpoint juga menerima `POST`.

---

## Data dan batasan penting

- MongoDB adalah sumber data aplikasi web. Data utama mencakup pengguna/sesi, master organisasi/fakultas/prodi dan aset, peminjaman/pengembalian, pengaduan/pemeliharaan, notifikasi, log aktivitas, serta konten landing page.
- Migrasi dari aplikasi Laravel/MySQL lama tidak otomatis dilakukan. Data lama (termasuk folder warisan `storage/`) harus diekspor dan dimigrasikan terpisah jika masih dibutuhkan.
- Newsletter tidak otomatis dikirim hanya dengan menyimpan subscriber. SMTP yang tersedia digunakan untuk kebutuhan reset password dan verifikasi email; pengingat keterlambatan disampaikan lewat notifikasi internal.
- Deployment memerlukan MongoDB yang dapat dijangkau. Penyimpanan foto persisten menggunakan Cloudinary, bukan filesystem sementara serverless.
- Verifikasi role, data, email, dan upload di environment target sebelum rilis.
- Folder `Audio/`, `ManualBook/`, `User Guide/`, dan `resources/images/` berisi aset/dokumentasi statis pendukung, bukan bagian dari alur runtime utama.

---

## Deployment

### Vercel

1. Hubungkan repository ke project Vercel.
2. Atur seluruh variabel environment wajib di **Project → Settings → Environment Variables** (lihat [Konfigurasi environment](#konfigurasi-environment)).
3. Gunakan MongoDB yang dapat diakses dari Vercel (misalnya MongoDB Atlas), bukan URI `localhost`.
4. Atur Cloudinary untuk upload persisten dan SMTP untuk reset password serta verifikasi email.
5. Deploy. `vercel.json` akan menjadwalkan cron `/api/cron/overdue-reminders` (02:00 UTC / 09:00 WIB). Pastikan `CRON_SECRET` diset agar cron terautentikasi.

### Umum

- Jalankan `npm run build` lalu `npm start` setelah environment disiapkan.
- Pastikan `SESSION_SECRET` dan `CRON_SECRET` minimal 32 karakter acak.
- Aplikasi tidak memerlukan master barang, ruangan, atau lokasi terpisah; seluruh informasi aset dimasukkan pada formulir aset.

---

## Perintah dan validasi

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan Next.js. |
| `npm run types:check` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm run build` | Membuat build produksi Next.js. |
| `npm start` | Menjalankan build produksi. |

`package.json` saat ini tidak mendefinisikan script `test`; gunakan `npm run types:check` dan `npm run build` sebagai validasi dasar. CI GitHub Actions menjalankan keduanya pada push ke `main` dan pull request (`npm ci` → `types:check` → `build`).

---

## Struktur proyek

```text
app/
  [[...segments]]/page.tsx  Resolusi halaman publik, autentikasi, dan dashboard + otorisasi
  api/                      Route handler API (Next.js Route Handlers)
  layout.tsx                Root layout
  not-found.tsx             Halaman 404
resources/
  js/pages/                 Halaman React (publik, auth, dashboard)
  js/components/            Komponen UI dan pemetaan halaman/menu (NextPage, Navbar, Footer, dll.)
  js/components/layouts/    Layout dashboard (DashboardLayout)
  js/components/dashboard/  Komponen khusus dashboard (Sidebar, Header, QR, chart, dll.)
  js/sections/              Bagian landing page (Hero, Overview, Calendar, dll.)
  js/lib/                   Logika sisi klien dan server (lib/server/*)
  js/types/                 Definisi tipe TypeScript
  js/data/                  Data statis landing
  css/                      Styling aplikasi (app.css, theme.css)
  images/                   Gambar sumber
public/
  images/                   Aset gambar publik & placeholder
  docs/                     Panduan per peran (admin/borrower/manager)
  audio/                    Suara notifikasi
  robots.txt, favicon.*     Aset metadata publik
ManualBook/                 PDF & cover manual book (public, admin, auth, peminjam)
User Guide/                 User flow per peran (markdown)
Audio/                      Aset audio
storage/                    Struktur folder warisan (tidak dipakai runtime utama)
.github/                    Dependabot dan workflow CI tests
```

---

## Dokumentasi pendamping

- [User Guide — Administrator](./User%20Guide/user-flow-admin.md)
- [User Guide — Pengelola](./User%20Guide/user-flow-pengelola.md)
- [User Guide — Peminjam](./User%20Guide/user-flow-peminjam.md)
- Panduan per peran (markdown) di `public/docs/`: `fams-admin-guide.md`, `fams-manager-guide.md`, `fams-borrower-guide.md`.
- Manual book PDF di `ManualBook/Manual Book Users/` (Landing Page, Auth Page, Admin, Peminjam) beserta cover dan poster di `ManualBook/Cover/` dan `ManualBook/Poster/`.
- `Checklist-Test-FAMS.md` — daftar periksa pengujian.

> Catatan: diagram UML yang dirujuk pada versi README sebelumnya tidak lagi tersedia di repository; dokumentasi alur peran kini tersedia dalam format markdown dan PDF yang disebut di atas.
