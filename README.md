# FAMS (Faculty Asset Management System)

FAMS adalah aplikasi web untuk mengelola aset fakultas dan proses peminjaman, pengembalian, pengaduan, serta pemeliharaan. README ini mendokumentasikan aplikasi yang ada di repository saat ini; backend web menggunakan Next.js dan MongoDB, bukan Laravel/MySQL.

## Teknologi

- Node.js 22 atau lebih baru.
- Next.js 16 (App Router), React 19, dan TypeScript.
- Tailwind CSS 4.
- MongoDB Node.js Driver 6; database default bernama `FAMS`.
- Nodemailer untuk email reset password.
- Cloudinary untuk penyimpanan foto terkelola pada deployment.
- API Route Handlers Next.js untuk autentikasi dan data aplikasi.

Diagram UML tersedia di [`UML Diagram/`](./UML%20Diagram/). Diagram merupakan dokumentasi pendamping; kode aplikasi adalah acuan utama untuk implementasi terbaru.

## Menjalankan secara lokal

1. Pasang Node.js 22+ dan jalankan MongoDB lokal atau siapkan MongoDB Atlas.
2. Salin `.env.example` menjadi `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Buat rahasia sesi acak dan isi `SESSION_SECRET` dengan nilai minimal 32 karakter:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Periksa dan sesuaikan konfigurasi di `.env.local`, lalu instal dependensi dan jalankan:

   ```powershell
   npm install
   npm run dev
   ```

5. Buka `http://localhost:3000`.

Untuk login, buat akun melalui halaman pendaftaran. Pendaftaran publik selalu membuat akun berperan `peminjam`; akun `admin` dan `pengelola` harus disiapkan oleh administrator melalui pengelolaan pengguna atau proses seed/manual yang sesuai. Proyek tidak menyediakan kredensial demo baku.

## Konfigurasi environment

| Variabel | Kegunaan |
|---|---|
| `MONGODB_URI` | URI koneksi MongoDB. Gunakan instance yang dapat dijangkau dari lingkungan aplikasi. |
| `MONGODB_DB` | Nama database; default `FAMS`. |
| `SESSION_SECRET` | Rahasia acak minimal 32 karakter untuk menandatangani cookie sesi. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Kredensial OAuth 2.0 aplikasi dari Google Cloud untuk login dan pendaftaran Google. |
| `GOOGLE_REDIRECT_URI` | URI callback OAuth persis seperti yang didaftarkan di Google Cloud, misalnya `http://localhost:3000/api/auth/google/callback`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Kredensial Cloudinary untuk upload foto aset, profil, dan konten. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Konfigurasi SMTP untuk email reset password. |
| `CRON_SECRET` | Rahasia untuk mengautentikasi pemanggilan jadwal pengingat keterlambatan. |
| `NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL` | Opsional; mengganti tautan installer desktop Windows pada landing page. |

Reset password membutuhkan SMTP yang valid. Jika menggunakan Gmail, aktifkan Verifikasi 2 Langkah dan gunakan App Password. Upload foto terkelola memerlukan konfigurasi Cloudinary. Ganti semua nilai contoh sebelum menjalankan atau deploy aplikasi; jangan commit `.env`, `.env.local`, atau kredensial.

Untuk Vercel, atur seluruh variabel yang dibutuhkan pada **Project → Settings → Environment Variables**. Jangan gunakan URI `localhost` untuk MongoDB di deployment; gunakan database yang dapat diakses dari Vercel, misalnya MongoDB Atlas. Atur Cloudinary untuk upload persisten dan SMTP untuk reset password. `vercel.json` menjalankan pengingat keterlambatan setiap hari pukul 09.00 dan 15.00 WIB melalui notifikasi dalam aplikasi; cron Vercel menggunakan UTC dan jadwal lebih dari sekali sehari memerlukan paket Pro. Pengingat hanya berlaku selama aset masih berstatus `Dipinjam` setelah tanggal pengembalian.

### Menyiapkan Google OAuth

1. Di Google Cloud Console, buat/pilih project, konfigurasi **OAuth consent screen**, lalu buat OAuth client dengan tipe **Web application**.
2. Tambahkan origin aplikasi pada **Authorized JavaScript origins** (contoh lokal: `http://localhost:3000`) dan URI berikut pada **Authorized redirect URIs**: `http://localhost:3000/api/auth/google/callback`.
3. Isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `GOOGLE_REDIRECT_URI` di `.env.local`. Pada deployment, set variabel yang sama pada environment platform dan gunakan callback HTTPS di domain aktif.
4. Mulai ulang aplikasi. Tombol **Lanjutkan dengan Google**/**Daftar dengan Google** akan meminta Google menampilkan pemilih akun. Email terverifikasi yang belum terdaftar otomatis dibuat sebagai akun `peminjam`; pengguna baru perlu melengkapi nomor handphone serta data peminjam sebelum mengajukan peminjaman.

Jangan pernah menaruh `GOOGLE_CLIENT_SECRET` di variabel `NEXT_PUBLIC_*`, source code, atau repository.

## Akses pengguna dan menu

Semua halaman dashboard memerlukan sesi aktif. Pengguna tanpa sesi diarahkan ke `/login`. Hak akses halaman dashboard diperiksa di server; navigasi sidebar juga disaring menurut role.

| Role | Akses utama |
|---|---|
| `admin` | Seluruh halaman dashboard, termasuk manajemen pengguna/akademik, log aktivitas, pengelolaan pesan kontak dan konten landing page. |
| `pengelola` | Operasional aset, peminjaman/persetujuan, pemrosesan QR, pengembalian/pemeriksaan, pengaduan/pemeliharaan, laporan, notifikasi, panduan, dan profil. Tidak dapat membuka manajemen pengguna, log aktivitas, atau halaman admin untuk pesan kontak dan konten landing page. |
| `peminjam` | Dashboard, artikel/panduan, katalog aset, data dan kalender peminjaman, pengembalian/testimoni, pengaduan serta riwayatnya, notifikasi, panduan, dan profil. |

Peran tidak dapat dipilih melalui pendaftaran publik. Akses API juga bergantung pada autentikasi dan pemeriksaan yang diterapkan pada endpoint terkait.

## Halaman dan route web

Landing page, halaman autentikasi, dan dashboard menggunakan route catch-all Next.js di `app/[[...segments]]/page.tsx`; isi halaman dipetakan di `resources/js/components/NextPage.tsx`.

**Halaman publik dan autentikasi**

- `/` — Beranda: hero, ringkasan aset, kalender, pratinjau katalog dan artikel, ringkasan Tentang, FAQ, serta footer dengan langganan email. Splash screen ditampilkan pada Beranda.
- `/tentang` — pengenalan, unduhan desktop Windows, fakultas, ruang lingkup, fitur, dan alur kerja FAMS.
- `/katalog`, `/artikel`, `/kontak` — halaman publik katalog aset, artikel, serta formulir kontak.
- `/inclusive-design`, `/responsive-design` — halaman dokumentasi/pratinjau desain.
- `/privacy` — kebijakan privasi, termasuk penggunaan data dasar Google untuk login.
- `/login`, `/register`, `/forgot-password`, `/forgot-password/verify`, `/reset-password`, `/verify-email` — alur autentikasi dan reset password. URL lama `/splash-login` langsung mengarah ke `/login`.

### Manualbook halaman publik

Bagian ini mendokumentasikan halaman publik sesuai daftar pada `Landing page Manualbook FAMS.docx`. Panduan lengkap yang dapat dibaca terpisah tersedia di [Project Documentation/Panduan Pengguna Halaman Publik.md](./Project%20Documentation/Panduan%20Pengguna%20Halaman%20Publik.md). Pengunjung dapat membaca halaman publik tanpa login, tetapi pengajuan peminjaman harus dilanjutkan dengan akun FAMS.

#### Navbar, mode tema, dan kontrol global

Navbar menempel di bagian atas layar. Setelah halaman digulir, latar dan bayangannya berubah; tautan ke bagian yang sedang aktif diberi penanda. Logo FAMS kembali ke Beranda. Tautan **Beranda** membuka `/#beranda`, **Tentang** menuju bagian pengenalan pada Beranda (halaman lengkap ada di `/tentang`), **Katalog Aset** membuka `/katalog#aset`, **Artikel** membuka `/artikel#artikel`, dan **Kontak** membuka `/kontak`.

Pada layar desktop tautan tampil berjajar; pada tablet navigasi berpindah ke baris di bawah logo/aksi dan tautan yang tidak muat masuk menu **Lainnya**. Pada ponsel tombol menu membuka panel berisi tautan, akses akun atau tombol login/pengajuan, dan kontrol yang sesuai status login. Panel dapat ditutup dengan tombol tutup, klik di luar, Escape, atau setelah tautan dipilih.

Untuk pengunjung tanpa sesi, navbar menyediakan **Ajukan Peminjaman** (login dengan tujuan kembali ke formulir peminjaman) dan **Masuk**. Jika sudah login, navbar menampilkan menu akun. Pada desktop menu ini menyediakan dashboard, pintasan sesuai peran (admin/pengelola ke pemantauan aset; peminjam ke pinjam aset), profil, dan keluar. Pada ponsel tersedia kartu akun, dashboard, dan keluar.

Ikon bulan/matahari mengganti mode gelap dan terang. Pilihan tema disimpan di browser sehingga digunakan kembali saat kunjungan berikutnya. Tombol pesan mengambang di kanan bawah membuka pilihan WhatsApp **081292731092**, Instagram **@fti.unsap**, dan situs **fti.unsap.ac.id**. Setelah halaman digulir, tombol kembali ke atas muncul di kiri bawah. Pada Beranda, splash screen menampilkan animasi huruf F-A-M-S, lalu menghilang otomatis; splash mengikuti preferensi pengurangan gerak dan tidak muncul di halaman publik lainnya.

#### Beranda — `/`

Hero mengenalkan FAMS sebagai sistem untuk mengelola aset/fasilitas, peminjaman, kondisi, dan pengembalian. Judul berganti di antara pesan pengelolaan aset. **Jelajahi FAMS** menuju anchor `#fitur`; uraian fitur lengkap tersedia di `/tentang#fitur`. **Tentang FAMS** menggulir ke ringkasan Tentang. Label 01–03 menjelaskan fokus data terpusat, peminjaman terorganisir, dan pemantauan kondisi—bukan angka inventaris aktual. Garis di tepi atas menunjukkan progres gulir.

Bagian **Ringkasan Aset** menampilkan Total Aset, Dipinjam, Perlu Diperiksa, dan Maintenance berdasarkan data aset publik yang berhasil dimuat. Saat menunggu, kartu menunjukkan status memuat; bila gagal, halaman menjelaskan bahwa data tidak tersedia dan menyarankan memuat ulang.

**Kalender Peminjaman** memuat jadwal peminjaman dan maintenance. Ringkasan menghitung jadwal pada bulan yang ditampilkan. Tombol sebelumnya/berikutnya mengubah bulan atau tahun; **Hari ini** kembali ke periode sekarang. Pilih tanggal untuk melihat jadwal yang mencakup hari tersebut. Penanda kalender membedakan tanggal pilihan, hari ini, peminjaman, permintaan menunggu persetujuan, dan maintenance. Panel detail menampilkan jadwal untuk tanggal terpilih; daftar peminjaman dapat dipaginasi.

**Pratinjau katalog** memperlihatkan sebagian aset dan kartu detail; **Buka katalog lengkap** menuju halaman `/katalog`. **Ringkasan Tentang dan alur kerja** menerangkan urutan mencari/memilih aset, mengajukan pinjaman, menunggu persetujuan pengelola, lalu menggunakan dan mengembalikan aset. Pengajuan sungguhan tetap memerlukan login dan keputusan pengelola.

**Pratinjau artikel** menampilkan hingga tiga artikel; kartu membuka konten artikel dan **Lihat semua artikel** membuka `/artikel`. **FAQ** menampilkan pertanyaan dan jawaban yang dapat dibuka/tutup; **Hubungi kami** menuju `/kontak`.

#### Tentang — `/tentang`

Urutan bagian halaman: pengenalan dan alur aset; aplikasi desktop; fakultas UNSAP; ruang lingkup; fitur FAMS; cara kerja. Bagian pembuka menjelaskan koordinasi pengelolaan aset, peminjaman, pengembalian, dan pemeliharaan. **Pelajari alur kerja** menuju bagian proses.

Bagian desktop menyediakan **Unduh Installer Windows** untuk installer `.EXE` Windows 64-bit. URL unduhan dapat dikonfigurasi pada deployment; unduhan tidak berfungsi jika URL installer belum diatur. Bagian fakultas menampilkan fakultas aktif dari data aplikasi dan tautan ke situs UNSAP. Ruang lingkup menyebut pemanfaatan pada Fakultas Teknologi Informasi, termasuk program studi Informatika dan Sistem Informasi.

Kartu fitur menerangkan **Manajemen Aset** (identitas, kategori, lokasi, foto, kondisi, riwayat), **Peminjaman Terstruktur** (tujuan, jadwal, penanggung jawab, persetujuan), **Pengembalian** (pencatatan dan pemeriksaan), **Perawatan Aset** (pengaduan/tindak lanjut/riwayat), dan **Laporan Pengelolaan** (aset, transaksi, keterlambatan, perawatan). Diagram **Cara Kerja** menjabarkan pencarian sampai pengembalian dan menyediakan navigasi antar langkah; kebijakan dan SOP pengelola tetap menjadi acuan pelaksanaan.

#### Katalog Aset — `/katalog#aset`

Hero menjelaskan pencarian fasilitas menurut nama, kategori, lokasi, dan ketersediaan. **Lihat daftar aset** menggulir ke daftar; **Cara peminjaman** membuka alur di `/tentang#cara-kerja`.

Kolom **Cari dan Filter Aset** mencari nama, kode, atau lokasi. **Filter Katalog Aset** menyaring berdasarkan kategori dan status ketersediaan; kategori diambil dari data katalog. Jumlah hasil menunjukkan jumlah aset yang tampil dibanding seluruh hasil cocok. Kartu aset membuka dialog rincian; informasi yang tersedia dapat mencakup status/kondisi, lokasi dan foto. Pagination menavigasi daftar dan **Hapus semua filter** mengembalikan pencarian, kategori, dan status ke nilai awal. Halaman membedakan status memuat, error, katalog kosong, dan hasil yang tidak cocok dengan filter.

Ajakan di bawah katalog mengarahkan peminjam yang sudah login ke formulir; pengunjung tanpa sesi diminta login terlebih dahulu. Admin mendapat pintasan ke dashboard untuk memantau aset.

#### Artikel — `/artikel#artikel`

Hero menawarkan panduan praktis dan wawasan tentang inventaris, peminjaman, pemeliharaan, dan fasilitas. **Jelajahi artikel** menuju daftar; **Kenali fitur FAMS** membuka fitur di `/tentang#fitur`.

Kolom pencarian mencocokkan judul, kategori, ringkasan, isi, dan tag. Filter kategori hanya menampilkan kategori yang ada pada artikel yang dimuat; **Hapus filter** membersihkan pencarian dan memilih semua kategori. Kartu membuka artikel lengkap dalam dialog. Daftar penuh menampilkan hingga sembilan artikel per halaman dan memakai pagination bila perlu; Beranda hanya menampilkan maksimal tiga. Pesan berbeda ditampilkan saat memuat, gagal memuat, belum ada artikel, atau hasil filter kosong.

#### Kontak — `/kontak`

Hero menjelaskan bahwa halaman ini menerima pertanyaan, kendala, dan masukan. **Kirim pertanyaan** menuju formulir; **Lihat alur layanan** membuka `/tentang#cara-kerja`. Ilustrasi percakapan di hero adalah contoh penggunaan formulir, bukan chat dukungan live.

Panel informasi menunjukkan pengelola FAMS, email, dan lokasi. Email resmi belum ditetapkan dan lokasi masih disebut umum sebagai fakultas/institusi terkait. Formulir wajib diisi: nama (3–100 karakter), email valid (maks. 150 karakter), kategori (Informasi Umum, Peminjaman Aset, Pengembalian Aset, Ketersediaan Aset, Kondisi dan Kerusakan Aset, Maintenance, atau Lainnya), subjek (3–150 karakter), dan pesan (10–1.000 karakter). Penghitung karakter ditampilkan untuk pesan.

**Kirim Pertanyaan** mengirim data ke aplikasi dan menampilkan status proses. Jika berhasil, konfirmasi menyatakan pesan masuk ke pengelola dan dapat dipantau di menu **Pesan Kontak**; **Kirim pertanyaan lainnya** membuka formulir kosong lagi. **Reset** menghapus isian. Bila terjadi kesalahan, pesan ditampilkan agar pengguna dapat mencoba kembali.

#### Footer dan pembaruan email

Di atas footer terdapat formulir **Ikuti pembaruan FAMS**. Masukkan email valid, centang persetujuan menerima informasi, lalu tekan **Berlangganan**; tombol aktif setelah persetujuan diberikan. Hasil pendaftaran atau error ditampilkan dan isian berhasil dikosongkan. Pendaftaran subscriber tersimpan, tetapi tidak dengan sendirinya mengaktifkan pengiriman newsletter otomatis.

Footer memuat logo/nama dan kepanjangan FAMS, deskripsi sistem, identitas **Kelompok Noventra · Informatika 5A**, grup tautan **Jelajahi** (Beranda, Tentang, Katalog Aset, Artikel, Kontak, Kebijakan Privasi), dan **Informasi Kontak**. Kontak footer saat ini menyatakan bahwa kontak resmi belum ditambahkan. Baris paling bawah menampilkan tahun berjalan, FAMS/Kelompok Noventra, dan **Kembali ke beranda**.

Data ringkasan, kalender, katalog, artikel, FAQ, fakultas, dan subscription berasal dari layanan aplikasi; konten dapat berubah atau tidak tersedia. Status publik bukan jaminan aset dapat langsung dipinjam: pengajuan dan persetujuan tetap dilakukan di sistem setelah login.

**Dashboard** (memerlukan login dan mengikuti batas akses role)

- `/dashboard`, `/dashboard/artikel`
- `/dashboard/aset`, `/dashboard/aset/katalog` — data aset dan katalog; tidak lagi memerlukan master barang, ruangan, atau lokasi.
- `/dashboard/peminjaman`, `/dashboard/peminjaman/kalender`, `/dashboard/peminjaman/persetujuan`, `/dashboard/peminjaman/qr-scan`
- `/dashboard/pengembalian`, `/dashboard/pengembalian/pemeriksaan`, `/dashboard/pengembalian/testimoni`
- `/dashboard/pengaduan`, `/dashboard/pengaduan/riwayat`, `/dashboard/pemeliharaan`
- `/dashboard/laporan` serta subhalaman `/aset`, `/peminjaman`, `/pengembalian`, `/kerusakan`, `/pemeliharaan`, `/pengguna`, dan `/organisasi`
- `/dashboard/notifikasi`, `/dashboard/log-aktivitas`
- `/dashboard/pengguna`, `/dashboard/pengguna/organisasi`, `/dashboard/pengguna/fakultas`, `/dashboard/pengguna/prodi`
- `/dashboard/pengaturan`, `/dashboard/pengaturan/profil`, `/dashboard/pengaturan/pesan-kontak`, `/dashboard/pengaturan/artikel`, `/dashboard/pengaturan/faq`, `/dashboard/pengaturan/testimoni`, `/dashboard/pengaturan/subscriber`

Route lama `/dashboard/peminjaman/pengajuan` diarahkan ke `/dashboard/peminjaman`; `/dashboard/pemeliharaan/jadwal` diarahkan ke `/dashboard/pemeliharaan`.

## Fitur aplikasi

- **Akun dan profil:** pendaftaran peminjam, login/logout, pengaturan profil dan password, sesi yang dapat dicabut, serta reset password melalui kode email. Password disimpan sebagai hash; cookie sesi menggunakan `HttpOnly`.
- **Manajemen data:** CRUD pengguna, organisasi, fakultas, program studi, dan aset. Semua informasi barang/ruangan, jenis, lokasi, pengadaan, dan dokumentasi dimasukkan langsung pada formulir aset.
- **Identitas aset:** setiap unit memiliki ID dan kode QR unik; foto aset dan foto lokasi dapat disimpan dalam beberapa gambar.
- **Katalog dan pemrosesan QR:** katalog aset serta pemindaian QR peminjaman saat serah terima dan penerimaan aset kembali.
- **Peminjaman dan pengembalian:** peminjaman melalui persetujuan; saat aset fisik dikembalikan, pengelola memindai QR peminjaman yang sama lalu memeriksa kondisinya. Kondisi baik langsung tersedia; kerusakan langsung masuk Maintenance.
- **Pengaduan dan pemeliharaan:** laporan kerusakan yang diajukan peminjam menunggu persetujuan sebelum masuk Maintenance; kerusakan hasil pemeriksaan pengelola saat pengembalian langsung ditangani.
- **Notifikasi dan log aktivitas:** notifikasi per pengguna, status baca, serta pencatatan aktivitas yang dapat dilihat sesuai role.
- **Laporan:** ringkasan dan laporan aset, transaksi, pemeliharaan, pengguna, dan organisasi.
- **Konten landing page:** pengelolaan artikel, FAQ, testimoni, pesan kontak, dan subscriber. Pendaftaran subscriber tersimpan; pengiriman newsletter massal memerlukan integrasi tambahan.
- **Foto dan file:** upload foto profil, aset, dan konten menggunakan Cloudinary.

Pengunjung tanpa login dapat melihat konten publik. Beberapa bagian landing page, seperti metrik dan katalog, menggunakan data pratinjau/demonstrasi ketika tidak tersedia data live; jangan menyajikan data contoh sebagai inventaris aktual.

## API

API berada di `app/api/` dan dikelompokkan berdasarkan fitur: `/api/auth/*`, `/api/profile/*`, `/api/admin/*`, `/api/dashboard/*`, `/api/catalog/*`, `/api/academic-catalog`, `/api/borrowings/*` (termasuk `/api/borrowings/qr-scan`), `/api/returns/*`, `/api/complaints/*`, `/api/notifications/*`, `/api/activity-logs/*`, `/api/landing/*`, `/api/contact`, `/api/subscriptions`, dan `/api/testimonials`.

Endpoint admin mengelola data dan konten; endpoint operasional menangani transaksi, pemeriksaan akses, notifikasi, serta pencatatan. Lihat route handler di `app/api/` untuk metode HTTP, skema payload, dan otorisasi setiap endpoint.

## Data dan batasan penting

- MongoDB adalah sumber data aplikasi web. Data utama mencakup pengguna/sesi, master organisasi dan aset, peminjaman/pengembalian, pengaduan/pemeliharaan, notifikasi, log aktivitas, serta konten landing page.
- Migrasi dari aplikasi Laravel/MySQL lama tidak otomatis dilakukan. Data lama harus diekspor dan dimigrasikan terpisah jika masih dibutuhkan.
- Newsletter tidak otomatis dikirim hanya dengan menyimpan subscriber. SMTP yang tersedia digunakan untuk kebutuhan reset password; pengingat keterlambatan disampaikan lewat notifikasi internal.
- Deployment memerlukan MongoDB yang dapat dijangkau. Penyimpanan foto persisten menggunakan Cloudinary, bukan filesystem sementara serverless.
- Verifikasi role, data, email, dan upload di environment target sebelum rilis.

## Perintah dan validasi

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan. |
| `npm run types:check` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm run build` | Membuat build produksi Next.js. |
| `npm start` | Menjalankan build produksi. |

`package.json` saat ini tidak mendefinisikan script `test`; jalankan pemeriksaan tipe dan build untuk validasi dasar.

## Struktur utama

```text
app/
  [[...segments]]/page.tsx  Resolusi halaman publik dan dashboard
  api/                      Route handler API
resources/
  js/pages/                 Halaman React
  js/components/            Komponen dan pemetaan halaman/menu
  js/lib/                   Logika sisi klien dan server
  js/sections/              Bagian landing page
  css/app.css               Styling aplikasi
database/                   Migrasi, seeder, dan factory warisan
public/                     Aset statis
UML Diagram/                Dokumentasi diagram
```
