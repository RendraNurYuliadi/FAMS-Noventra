# Dokumen Judul Proyek

## Identitas proyek

| Elemen | Keterangan |
|---|---|
| Judul resmi | **Faculty Asset Management System** |
| Nama singkat | **FAMS** |
| Jenis sistem | Aplikasi web untuk pengelolaan aset fakultas dan proses layanan terkait |
| Pengguna utama | Administrator, pengelola aset, dan peminjam |
| Platform utama | Web responsif |
| Bahasa antarmuka | Bahasa Indonesia |
| Basis data aplikasi web | MongoDB |
| Status dokumen | Deskripsi berdasarkan implementasi repository saat ini |

## Judul lengkap

**Faculty Asset Management System (FAMS): Sistem Informasi Pengelolaan Aset Fakultas dan Layanan Peminjaman Berbasis Web**

## Ringkasan proyek

Faculty Asset Management System (FAMS) adalah aplikasi web yang mendukung pengelolaan informasi aset fakultas serta alur layanan yang berhubungan dengan penggunaan aset. Aplikasi menyediakan katalog dan pencatatan aset terpadu, termasuk kategori dan lokasi, peminjaman, persetujuan, pengembalian, pemeriksaan kondisi, pelaporan kerusakan, tindak lanjut pemeliharaan, dan pelaporan operasional.

Di luar fungsi internal, FAMS juga memiliki halaman publik yang menyajikan informasi mengenai sistem dan aset, kalender peminjaman, artikel, FAQ, testimoni, formulir kontak, dan pendaftaran email subscriber. Fitur internal memerlukan sesi pengguna dan dibatasi berdasarkan peran.

Nama FAMS merupakan akronim dari **Faculty Asset Management System**. Istilah “aset fakultas” dalam dokumen ini merujuk pada catatan inventaris dengan kategori Barang atau Ruangan serta lokasi yang dimasukkan langsung pada data aset; bukan pernyataan bahwa data inventaris suatu institusi tertentu sudah dimasukkan atau diverifikasi.

## Permasalahan yang dituju

Pengelolaan aset dan layanan peminjaman memerlukan pencatatan yang tertib dan dapat ditelusuri. Tanpa sistem yang terpusat, informasi tentang identitas aset, lokasi, kondisi, ketersediaan, penanggung jawab, dan riwayat transaksi berisiko tersebar di berbagai catatan atau sulit ditemukan kembali. Proses pengajuan, persetujuan, pengembalian, serta tindak lanjut kerusakan juga memerlukan komunikasi dan pembaruan status yang jelas.

FAMS dirancang untuk menyediakan satu aplikasi yang menghubungkan data aset dengan proses operasionalnya. Informasi kategori, lokasi, dan detail inventaris dikelola langsung pada satu formulir Data Aset, bersama transaksi berstatus, pembatasan akses pengguna, notifikasi, dan riwayat aktivitas.

## Gambaran fungsi

1. **Mencatat aset secara terpadu.** Formulir aset menyimpan kategori Barang atau Ruangan, detail inventaris, dan lokasi tanpa CRUD master terpisah.
2. **Menyajikan informasi.** Katalog publik/dashboard menampilkan informasi aset, status, lokasi, dan foto sesuai data yang tersedia serta cakupan akses.
3. **Mengelola peminjaman.** Peminjam mengirim pengajuan; admin/pengelola meninjau lalu menyetujui atau menolak.
4. **Mengelola pengembalian.** Pengelola memindai ulang QR peminjaman saat menerima aset fisik, memeriksa kondisinya, lalu langsung menetapkan status Tersedia atau Maintenance.
5. **Menangani kerusakan.** Kerusakan yang dikonfirmasi pengelola saat pengembalian langsung masuk Maintenance; laporan kerusakan dari peminjam menunggu persetujuan terlebih dahulu.
6. **Mendukung audit dan komunikasi.** Notifikasi dan log membantu pengguna mengikuti perubahan; formulir kontak menyalurkan masukan dari halaman publik.

## Karakteristik dan batasan status

- Implementasi web saat ini menggunakan **Next.js, React, TypeScript, dan MongoDB**.
- Peran utama adalah `admin`, `pengelola`, dan `peminjam`.
- Pendaftaran publik membuat akun `peminjam`; peran administratif diberikan melalui jalur manajemen akun.
- Fitur foto untuk penggunaan persisten memerlukan Cloudinary.
- Email reset password memerlukan konfigurasi SMTP. Pencatatan subscriber bukan layanan pengiriman newsletter.
- Data sistem lama berbasis Laravel/MySQL tidak otomatis dipindahkan ke aplikasi web saat ini.
- Repository juga memiliki proyek installer desktop dan Android yang dikelola terpisah. Keberadaan proyek-proyek tersebut bukan bukti bahwa aplikasi web dan aplikasi mobile sudah terintegrasi penuh.

## Dokumen terkait

- [Latar belakang, tujuan, dan lingkup proyek](./LatarBelakang+Tujuan+Lingkup.md)
- [Technology stack dan arsitektur teknis](./TectStack.md)
- [README aplikasi](../README.md)
- [UAT Administrator](../UAT/admin.md)
- [UAT Pengelola](../UAT/pengelola.md)
- [UAT Peminjam](../UAT/peminjam.md)
- [UAT Landing Page](../UAT/landing-page.md)
- [UAT Autentikasi](../UAT/auth.md)
