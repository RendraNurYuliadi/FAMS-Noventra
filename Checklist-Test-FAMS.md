# Bantuan Tes Aplikasi FAMS

Teman-teman, aku butuh bantuan untuk mengetes FAMS secepatnya. Ada perubahan pada alur pinjam barang, pengembalian, dan pemeliharaan. Tolong coba prosesnya sampai selesai, jangan hanya membuka lalu menutup menu.

## Yang berubah

- Jumlah barang di kartu mengikuti keadaan tiap barang.
- Pengajuan pinjam dan pengajuan perbaikan belum mengurangi jumlah barang sebelum disetujui.
- Satu jenis barang bisa punya beberapa keadaan sekaligus.
- Tampilan dan cara mengisi form juga diperbarui supaya lebih rapi dan mudah dibaca.
- Input yang salah dan klik berulang perlu dicoba supaya tidak membuat data ganda.
- Jika ada peminjam yang terlambat mengembalikan barang, sistem mengirim pengingat email satu kali sehari sampai form pengembalian diisi.

## Yang perlu dicoba

### Pinjam barang

- Ajukan pinjaman untuk 1 barang, beberapa barang, dan beberapa jenis barang sekaligus.
- Coba minta barang lebih banyak dari yang tersedia; aplikasi harus menolak jumlah yang kebanyakan.
- Minta Pengelola menyetujui dan menolak pengajuan, lalu cek status dan jumlah barangnya.
- Setelah pengajuan disetujui, scan QR untuk mengambil barang; scan kedua tidak boleh membuat pinjaman baru/ditolak.

### Kembalikan barang

- Isi form pengembalian, lalu minta Pengelola memeriksa barang.
- Coba kondisi **Baik**, **Rusak Ringan**, dan **Rusak Berat**, lalu cek barang masuk ke keadaan yang benar.
- Scan QR pengembalian sebelum barang diperiksa; aplikasi harus menolak.
- Scan QR pengembalian yang sama dua kali; proses kedua harus ditolak.

### Perbaiki barang

- Ajukan perbaikan lewat form biasa, lalu coba setujui dan selesaikan prosesnya.
- Coba barang rusak dari pengembalian; pastikan masuk ke daftar perbaikan.
- Pastikan perbaikan yang diajukan lewat form dan perbaikan karena barang rusak punya tanda dan jumlah yang berbeda.

### Cek jumlah barang yang bercampur

Pakai contoh **proyektor Qty:7** ini:

2 tersedia
1 pengajuan peminjaman (sudah di perikasa dan acc)
1 dipinjam
1 pengajuan pengembalian (sudah di perikasa dan acc)
1 pengajuan pemeliharan
1 pemeliharaan

### Cek tampilan, akun, dan input

- Coba sebagai Peminjam, Pengelola, dan Admin; tiap akun hanya boleh melakukan tugasnya.
- Coba isi jumlah dengan kosong, 0, angka minus, angka pecahan, atau lebih banyak dari yang tersedia; aplikasi harus menolak input yang salah.
- Coba form pinjam, pengembalian, dan perbaikan; pastikan pesan selesai muncul dan tulisan mudah dibaca.
- Coba kartu, tombol, filter, dan halaman utama; pastikan tulisan atau tombol tidak bertabrakan dan informasi tidak berulang.
- Klik tombol simpan berulang kali; data tidak boleh masuk dua kali.
- Cek email pengingat dengan data uji saja; jangan kirim email percobaan ke orang sungguhan.
