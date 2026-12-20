# User Flow Administrator FAMS

Dokumen ini merangkum alur kerja Administrator berdasarkan [Panduan Administrator FAMS](../public/docs/fams-admin-guide.md). Fokus administrator adalah mengelola data dan memantau operasional; persetujuan peminjaman serta pemeriksaan fisik pengembalian dilakukan oleh Pengelola.

## Alur kerja

1. **Menyiapkan data aset**: kelola nama, kode, kategori, lokasi, kondisi, dan foto aset. Barang dan Ruangan dipilih sebagai kategori pada formulir Data Aset.
2. **Mengelola data akademik**: kelola data fakultas dan program studi.
3. **Memantau pengguna**: tinjau akun, role, organisasi, dan afiliasi; verifikasi perubahan identitas melalui halaman Pengguna.
4. **Mendukung identifikasi aset**: gunakan QR aset untuk membuka detail publik dan mencetak label aset.
5. **Memantau operasional**: pantau pengajuan dan persetujuan peminjaman, pemeriksaan pengembalian, pengaduan, serta pemeliharaan.
6. **Mengelola konten dan evaluasi**: kelola artikel, FAQ, testimoni, subscriber, dan pesan kontak; gunakan laporan untuk evaluasi aset dan kegiatan operasional.

> **Catatan development:** saat daftar aset kosong, sistem mengisi otomatis 11 aset Barang dan 6 aset Ruangan dengan jumlah unit bervariasi. Fitur ini khusus development; foto aset hasil seed kosong.

## UML — Use Case Administrator

```plantuml
@startuml
left to right direction
actor Administrator
rectangle "FAMS" {
  usecase "Kelola data aset" as UC1
  usecase "Kelola fakultas dan\nprogram studi" as UC2
  usecase "Pantau akun, role,\ndan afiliasi pengguna" as UC3
  usecase "Verifikasi perubahan\nidentitas" as UC4
  usecase "Buka detail publik\nmelalui QR aset" as UC5
  usecase "Cetak label aset" as UC6
  usecase "Pantau transaksi,\npengaduan, dan pemeliharaan" as UC7
  usecase "Kelola konten dan\npesan kontak" as UC8
  usecase "Lihat laporan" as UC9
}
Administrator --> UC1
Administrator --> UC2
Administrator --> UC3
Administrator --> UC4
Administrator --> UC5
Administrator --> UC6
Administrator --> UC7
Administrator --> UC8
Administrator --> UC9
@enduml
```

## UML — Activity Diagram Administrator

```plantuml
@startuml
start
:Kelola data aset;
:Kelola fakultas dan program studi;
:Tinjau akun, role, organisasi,\ndan afiliasi pengguna;
if (Ada perubahan identitas?) then (Ya)
  :Verifikasi perubahan melalui halaman Pengguna;
endif
:Gunakan QR aset untuk detail publik\natau cetak label;
:Pantau transaksi dan status operasional;
:Kelola artikel, FAQ, testimoni,\nsubscriber, dan pesan kontak;
:Tinjau laporan untuk evaluasi;
stop
@enduml
```
