# Bantuan Tes Aplikasi FAMS

Teman-teman, aku butuh bantuan untuk mengetes FAMS secepatnya. Ada perubahan pada alur pinjam barang, pengembalian, dan pemeliharaan. Tolong coba prosesnya sampai selesai, jangan hanya membuka lalu menutup menu.

## Yang berubah

- Jumlah barang di kartu mengikuti keadaan tiap barang.
- Pengajuan pinjam dan laporan kerusakan peminjam menunggu persetujuan.
- Hasil pemeriksaan kerusakan saat pengembalian langsung masuk Maintenance tanpa persetujuan tambahan.
- Satu jenis barang bisa punya beberapa keadaan sekaligus.
- Tampilan dan cara mengisi form juga diperbarui supaya lebih rapi dan mudah dibaca.
- Input yang salah dan klik berulang perlu dicoba supaya tidak membuat data ganda.
- Jika ada peminjam yang terlambat mengembalikan barang, sistem mengirim pengingat email satu kali sehari sampai aset diterima melalui scan QR.

## Yang perlu dicoba

### Pinjam barang

- Ajukan pinjaman untuk 1 barang, beberapa barang, dan beberapa jenis barang sekaligus.
- Coba minta barang lebih banyak dari yang tersedia; aplikasi harus menolak jumlah yang kebanyakan.
- Minta Pengelola menyetujui dan menolak pengajuan, lalu cek status dan jumlah barangnya.
- Setelah pengajuan disetujui, scan QR untuk mengambil barang; scan kedua tidak boleh membuat pinjaman baru/ditolak.

### Kembalikan barang

- Setelah aset fisik dikembalikan, pindai ulang QR peminjaman yang telah disetujui; status berubah menjadi **Pemeriksaan Pengembalian**.
- Periksa kondisi **Baik**; status harus langsung menjadi **Tersedia**.
- Periksa kondisi **Rusak Ringan** dan **Rusak Berat**; status harus langsung menjadi **Maintenance** dan pekerjaan muncul di tab Pemeliharaan tanpa persetujuan.
- Pindai QR peminjaman berulang saat aset menunggu pemeriksaan atau setelah pengembalian selesai; pemrosesan ganda harus ditolak.

### Perbaiki barang

- Ajukan kerusakan lewat form Pengaduan; laporan harus menunggu persetujuan dan baru masuk Maintenance setelah disetujui.
- Coba barang rusak dari hasil pemeriksaan pengembalian; pastikan langsung masuk ke daftar Maintenance tanpa persetujuan.
- Pastikan sumber laporan peminjam dan hasil pemeriksaan pengembalian dapat dibedakan di Maintenance.

### Cek jumlah barang yang bercampur

Pakai contoh **proyektor Qty:7** ini:

2 tersedia
1 pengajuan peminjaman (sudah di perikasa dan acc)
1 dipinjam
1 pemeriksaan pengembalian
1 laporan kerusakan peminjam menunggu persetujuan
1 pemeliharaan

### Cek tampilan, akun, dan input

- Coba sebagai Peminjam, Pengelola, dan Admin; tiap akun hanya boleh melakukan tugasnya.
- Coba isi jumlah dengan kosong, 0, angka minus, angka pecahan, atau lebih banyak dari yang tersedia; aplikasi harus menolak input yang salah.
- Coba form pinjam dan laporan kerusakan; pastikan pesan selesai muncul dan tulisan mudah dibaca. Pengembalian tidak memakai formulir peminjam.
- Coba kartu, tombol, filter, dan halaman utama; pastikan tulisan atau tombol tidak bertabrakan dan informasi tidak berulang.
- Klik tombol simpan berulang kali; data tidak boleh masuk dua kali.
- Cek email pengingat dengan data uji saja; jangan kirim email percobaan ke orang sungguhan.
