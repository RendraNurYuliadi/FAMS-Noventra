# Manual Book Halaman Publik FAMS

Manual ini mencakup halaman dan fitur publik yang tercantum pada dokumen **Landing page Manualbook FAMS.docx**. Halaman publik dapat dibuka tanpa login. Login diperlukan untuk melanjutkan pengajuan peminjaman ke dashboard.

## Navigasi, tema, dan elemen global

### Navbar

Navbar berada di bagian atas dan tetap terlihat saat halaman digulir. Setelah halaman digulir, latar dan bayangannya berubah agar navigasi tetap mudah dibedakan. Bagian navigasi yang sedang dibuka atau terlihat ditandai sebagai aktif.

- Logo **FAMS** mengarah ke bagian Beranda.
- **Beranda** menuju `/#beranda`.
- **Tentang** menuju bagian tentang di Beranda; halaman `/tentang` juga tersedia untuk penjelasan lengkap.
- **Katalog Aset** membuka `/katalog#aset`.
- **Artikel** membuka `/artikel#artikel`.
- **Kontak** membuka `/kontak`.
- Tombol **Ajukan Peminjaman** mengarahkan pengguna ke login dengan tujuan kembali ke formulir peminjaman. Tombol ini hanya ditampilkan untuk pengunjung yang belum login.
- Tombol **Masuk** membuka halaman login dan juga hanya tampil untuk pengunjung yang belum login.

Pada layar lebar, tautan ditampilkan berjajar. Pada ukuran tablet, navbar menyediakan baris navigasi tersendiri; bila ruang tidak cukup, tautan yang tidak muat berada di menu **Lainnya**. Pada ponsel, tombol menu membuka panel navigasi, CTA login/peminjaman atau akses dashboard, dan **Keluar** jika pengguna sudah login. Panel dapat ditutup melalui tombol menu, klik di luar panel, tombol Escape, atau setelah memilih tautan.

Jika sudah login, tombol akun menampilkan nama dan foto profil. Menu desktop menyediakan **Buka Dasbor**, pintasan sesuai peran (**Pantau Kondisi Aset** untuk admin/pengelola atau **Pinjam Aset** untuk peminjam), **Profil Saya**, dan **Keluar**. Di ponsel tersedia kartu akun, **Dashboard**, dan **Keluar**.

### Mode terang dan gelap

Gunakan tombol ikon bulan/matahari di navbar untuk berganti tema. Pilihan diterapkan ke tampilan FAMS dan disimpan pada browser (local storage dan cookie) agar tetap digunakan saat halaman dibuka kembali. Tekan tombol yang sama lagi untuk kembali ke tema sebelumnya.

### Splash screen

Saat Beranda dibuka, layar pembuka menampilkan animasi empat keping huruf **F-A-M-S** yang tersusun menjadi identitas FAMS. Splash screen berjalan singkat lalu menghilang otomatis; tidak memerlukan klik dan tidak muncul sebagai bagian halaman Tentang, Katalog, Artikel, atau Kontak. Animasi mengikuti preferensi pengurangan gerak pada perangkat.

### Tombol kontak dan kembali ke atas

Tombol pesan mengambang di kanan bawah membuka pilihan kontak: WhatsApp **081292731092**, Instagram **@fti.unsap**, dan website resmi **fti.unsap.ac.id**. Tautan eksternal dibuka pada tab baru. Tombol **Kembali ke atas** muncul setelah halaman digulir cukup jauh dan mengembalikan tampilan ke bagian atas secara halus. Tombol ini berbeda dari formulir Kontak FAMS.

## 1. Beranda

URL: [https://fams-noventra.vercel.app/](https://fams-noventra.vercel.app/)

### Hero dan pengenalan

Judul utama menampilkan beberapa pesan pengelolaan aset secara bergantian. Deskripsi memperkenalkan FAMS sebagai sistem terpusat untuk aset, fasilitas, peminjaman, pemantauan kondisi, dan pengembalian. Ilustrasi di sisi judul menggambarkan fungsi sistem.

- **Jelajahi FAMS** menuju anchor `#fitur`; uraian fitur lengkap tersedia di `/tentang#fitur`.
- **Tentang FAMS** menggulir ke ringkasan tentang FAMS.
- Tiga label di bawah tombol merangkum data aset terpusat, peminjaman terorganisir, dan pemantauan kondisi; angka 01–03 adalah penanda informasi, bukan metrik inventaris.
- Garis tipis di tepi atas halaman menunjukkan progres gulir.

### Ringkasan aset

Empat kartu menyajikan **Total Aset**, **Dipinjam**, **Perlu Diperiksa**, dan **Maintenance**. Data publik diminta dari aplikasi dan dihitung dari aset yang dikirim oleh layanan. Angka dapat berubah. Selama pemuatan, kartu menampilkan status memuat; bila data gagal diperoleh, halaman menampilkan bahwa data tidak tersedia beserta pesan untuk mencoba kembali dengan memuat ulang.

### Kalender peminjaman

Kalender memperlihatkan jadwal peminjaman dan maintenance. Ringkasan di atas kalender menghitung jumlah masing-masing jadwal pada bulan yang terlihat. Gunakan tombol bulan/tahun sebelumnya atau berikutnya untuk berpindah periode, atau **Hari ini** untuk kembali ke bulan dan tanggal sekarang.

Pilih tanggal pada kalender untuk melihat detail jadwal hari tersebut. Penanda membedakan tanggal yang dipilih, hari ini, jadwal peminjaman, peminjaman yang menunggu persetujuan, dan maintenance. Panel detail mencantumkan peminjaman dan maintenance yang rentang tanggalnya mencakup tanggal terpilih; daftar peminjaman dibagi per halaman. Jika kalender gagal dimuat, pesan kesalahan ditampilkan.

### Pratinjau katalog aset

Menampilkan sebagian kartu aset untuk membantu pengunjung melihat contoh fasilitas, lokasi, dan status. Pilih kartu untuk membuka rincian aset. **Buka katalog lengkap** menuju `/katalog`, tempat pencarian, filter, detail, dan pagination tersedia.

### Ringkasan Tentang dan alur kerja

Bagian ini memperkenalkan pengelolaan aset dan memberi pintasan ke informasi FAMS serta alur kerja. Proses yang diterangkan adalah:

1. **Cari & Pilih Aset** — telusuri katalog dan periksa status ketersediaan.
2. **Ajukan Peminjaman** — pilih aset, isi tujuan dan jadwal, serta lengkapi penanggung jawab.
3. **Persetujuan Pengelola** — pengelola memeriksa permintaan dan mengirimkan keputusan/status kepada peminjam.
4. **Gunakan & Kembalikan** — gunakan sesuai tujuan dan jadwal, lalu kembalikan untuk pemeriksaan kondisi.

Pengajuan nyata dilakukan melalui akun FAMS; diagram dan ringkasan publik menjelaskan alur, bukan persetujuan otomatis.

### Pratinjau artikel

Menampilkan hingga tiga artikel yang dipublikasikan. Pilih kartu untuk membaca konten pada dialog artikel. **Lihat semua artikel** membuka halaman Artikel.

### FAQ

Pertanyaan dan jawaban dipublikasikan oleh pengelola dan disajikan sebagai daftar buka/tutup. Pilih pertanyaan untuk menampilkan atau menyembunyikan jawabannya. **Hubungi kami** menuju halaman Kontak.

## 2. Tentang FAMS

URL: [https://fams-noventra.vercel.app/tentang](https://fams-noventra.vercel.app/tentang)

Halaman ini menyusun penjelasan dalam urutan pengenalan alur aset, akses desktop, informasi fakultas, ruang lingkup, fitur, lalu cara kerja.

### Alur aset dan pengenalan

Bagian pembuka menjelaskan tujuan mengelola inventaris, peminjaman, pengembalian, dan pemeliharaan secara lebih terarah. Tombol **Pelajari alur kerja** menggulir ke penjelasan proses di halaman yang sama.

### Aplikasi desktop Windows

Bagian ini menjelaskan tersedianya installer desktop Windows dan menyediakan **Unduh Installer Windows**. Installer yang ditawarkan adalah `.EXE` Windows 64-bit; tautan unduh dapat dikonfigurasi oleh pengelola deployment. Unduhan mungkin tidak tersedia jika URL installer belum dikonfigurasi. Aplikasi desktop adalah cara lain mengakses FAMS, bukan pengganti akun atau proses backend FAMS.

### Fakultas UNSAP

Daftar fakultas aktif ditampilkan dari data aplikasi. Saat data dimuat atau belum tersedia, bagian ini menampilkan status yang sesuai. Tautan **Website UNSAP** membuka situs universitas.

### Ruang lingkup aplikasi

Bagian ini menjelaskan fokus penggunaan pada pengelolaan dan pengajuan peminjaman aset di lingkungan Fakultas Teknologi Informasi, khususnya program studi **Informatika** dan **Sistem Informasi**.

### Fitur FAMS

- **Manajemen Aset** — mengelola identitas, kategori, lokasi, foto, kondisi, dan riwayat aset.
- **Peminjaman Terstruktur** — mencatat tujuan, jadwal, penanggung jawab, dan persetujuan.
- **Pengembalian** — mencatat transaksi kembali dan memverifikasi kondisi aset.
- **Perawatan Aset** — mengelola pengaduan, tindak lanjut, dan riwayat maintenance.
- **Laporan Pengelolaan** — menyajikan ringkasan aset, transaksi, keterlambatan, dan perawatan.

### Cara kerja

Bagian alur kerja menguraikan langkah dari pencarian aset sampai pengembalian, termasuk informasi yang perlu disiapkan dan hasil setiap tahap. Gunakan tombol langkah sebelumnya/berikutnya pada diagram untuk berpindah penjelasan. Detail pelaksanaan tetap mengikuti kebijakan dan SOP pengelola; permintaan peminjaman sebenarnya memerlukan login dan keputusan pengelola.

## 3. Katalog Aset

URL: [https://fams-noventra.vercel.app/katalog#aset](https://fams-noventra.vercel.app/katalog#aset)

### Pengantar katalog

Hero katalog menjelaskan bahwa pengunjung dapat menelusuri nama, kategori, lokasi, dan ketersediaan aset. **Lihat daftar aset** menggulir ke daftar; **Cara peminjaman** membuka penjelasan cara kerja di halaman Tentang.

### Pencarian, filter, dan hasil

1. Masukkan nama, kode, atau lokasi pada kolom pencarian.
2. Buka **Filter Katalog Aset**, lalu pilih kategori atau status ketersediaan. Pilihan kategori berasal dari aset yang tersedia; status dapat dilihat bersama panduan status.
3. Jumlah hasil menunjukkan aset pada halaman saat ini dan total hasil yang cocok.
4. Gunakan pagination untuk berpindah halaman; daftar akan menggulir kembali ke awal katalog.
5. **Hapus semua filter** mengosongkan pencarian dan mengembalikan kategori serta status ke pilihan semua.

Katalog dimuat dari data publik aplikasi. Halaman membedakan proses pemuatan, kesalahan pemuatan, katalog yang belum berisi aset, dan pencarian/filter yang tidak menemukan hasil.

### Kartu dan detail aset

Pilih kartu aset untuk membuka dialog detail. Dialog menyajikan informasi yang tersedia tentang aset, status/kondisi, lokasi/foto, dan rincian terkait; isinya mengikuti data yang disimpan sehingga beberapa informasi mungkin tidak tersedia pada setiap aset. Tutup dialog untuk kembali ke hasil katalog.

### Pengajuan peminjaman

Ajakan di bawah daftar membantu melanjutkan ke langkah berikutnya. Peminjam yang sudah login diarahkan ke formulir pengajuan; pengunjung tanpa sesi diminta login lalu dikembalikan ke formulir tersebut. Admin melihat pintasan pemantauan dashboard, sedangkan role lain tidak selalu memiliki CTA pengajuan.

## 4. Artikel

URL: [https://fams-noventra.vercel.app/artikel#artikel](https://fams-noventra.vercel.app/artikel#artikel)

### Pengantar dan isi artikel

Hero memperkenalkan panduan praktis, tips, dan wawasan tentang inventaris, peminjaman, pemeliharaan, serta penggunaan fasilitas. **Jelajahi artikel** menggulir ke daftar; **Kenali fitur FAMS** membuka bagian fitur di Tentang.

### Cari, filter, dan baca

- Kolom **Cari artikel** mencari teks pada judul, kategori, ringkasan, isi, dan tag.
- Pilih kategori untuk mempersempit artikel. Daftar kategori berasal dari artikel yang dimuat.
- **Hapus filter** mengosongkan pencarian dan memilih semua kategori.
- Pilih kartu untuk membuka artikel lengkap dalam dialog, lalu tutup dialog untuk kembali ke daftar.
- Halaman daftar menampilkan paling banyak sembilan artikel sekaligus; gunakan pagination bila hasil lebih banyak. Pratinjau Beranda hanya menampilkan paling banyak tiga artikel.

Konten dimuat dari artikel yang dipublikasikan. Bila belum ada artikel, muncul pesan bahwa belum ada artikel dipublikasikan; bila permintaan gagal atau pencarian tidak cocok, halaman memberi pesan yang sesuai.

## 5. Kontak

URL: [https://fams-noventra.vercel.app/kontak](https://fams-noventra.vercel.app/kontak)

### Pengantar dan tautan halaman

Hero menjelaskan bahwa halaman menerima pertanyaan, kendala, dan masukan. **Kirim pertanyaan** menggulir ke formulir; **Lihat alur layanan** membuka alur kerja pada halaman Tentang. Ilustrasi percakapan merupakan contoh cara menggunakan formulir, bukan percakapan dukungan langsung.

### Informasi kontak

Panel menampilkan **Pengelola FAMS**, **Email**, dan **Lokasi**. Email resmi belum ditetapkan pada implementasi saat ini dan lokasi ditulis umum sebagai fakultas/institusi terkait. Untuk mengirim pesan, gunakan formulir halaman ini.

### Mengirim pertanyaan atau masukan

Semua kolom wajib diisi:

1. **Nama Lengkap** — 3–100 karakter.
2. **Alamat Email** — alamat email valid, maksimal 150 karakter.
3. **Kategori Pertanyaan** — Informasi Umum, Peminjaman Aset, Pengembalian Aset, Ketersediaan Aset, Kondisi dan Kerusakan Aset, Maintenance, atau Lainnya.
4. **Subjek Pertanyaan** — ringkasan topik 3–150 karakter.
5. **Pertanyaan atau Pesan** — uraian minimal 10 dan maksimal 1.000 karakter. Penghitung karakter membantu memantau batas tersebut.

Pilih **Kirim Pertanyaan** untuk mengirim ke aplikasi. Saat permintaan berlangsung, tombol menunjukkan status pengiriman. Setelah berhasil, formulir diganti konfirmasi bahwa pesan masuk ke pengelola dan dapat dipantau lewat menu **Pesan Kontak**. **Kirim pertanyaan lainnya** menampilkan formulir baru. **Reset** mengosongkan isian; bila terjadi kesalahan pengiriman, pesan kesalahan muncul agar pengguna dapat memperbaiki atau mencoba kembali.

## 6. Footer dan langganan email

Footer tampil pada bagian bawah halaman publik. Di bagian atas footer terdapat formulir **Ikuti pembaruan FAMS**. Masukkan email yang valid, setujui penerimaan informasi melalui checkbox, lalu pilih **Berlangganan**. Tombol tidak aktif sebelum persetujuan diberikan. Hasil berhasil atau pesan kesalahan ditampilkan setelah formulir diproses. Pendaftaran menyimpan subscriber; fitur ini bukan jaminan newsletter otomatis akan dikirim.

Bagian footer lainnya:

- **Identitas FAMS** — logo/nama, kepanjangan Faculty Asset Management System, dan deskripsi sistem pengelolaan aset serta fasilitas.
- **Identitas kelompok** — Kelompok Noventra · Informatika 5A.
- **Jelajahi** — tautan ke Beranda, Tentang, Katalog Aset, Artikel, Kontak, serta Kebijakan Privasi.
- **Informasi Kontak** — keterangan Faculty Asset Management System, Kelompok Noventra, dan status bahwa kontak resmi belum ditambahkan.
- **Baris penutup** — tahun berjalan, nama FAMS dan Kelompok Noventra, serta tautan **Kembali ke beranda**.

## Catatan penggunaan

- Ringkasan aset, kalender, katalog, fakultas, FAQ, artikel, dan langganan menggunakan layanan/data aplikasi; isi dan jumlahnya dapat berubah, kosong, sedang dimuat, atau gagal dimuat.
- Angka di kartu ringkasan dan jadwal menunjukkan data yang berhasil dimuat saat itu, bukan jaminan ketersediaan aset di kemudian hari.
- Status katalog dan kalender membantu memberi gambaran, tetapi konfirmasi peminjaman tetap mengikuti proses persetujuan pengelola.
- Halaman publik memberi informasi; untuk mengajukan pinjaman, pengguna harus masuk ke akun FAMS.
- Kanal email dan lokasi resmi belum ditetapkan pada halaman kontak/footer saat manual ini diperbarui.
