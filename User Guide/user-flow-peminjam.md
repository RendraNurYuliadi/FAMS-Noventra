# User Flow Peminjam FAMS

Dokumen ini merangkum alur kerja Peminjam berdasarkan [Panduan Peminjam FAMS](../public/docs/fams-borrower-guide.md).

## Alur kerja

1. **Mencari aset**: buka katalog, gunakan pencarian atau filter, lalu periksa status, kondisi, lokasi, dan detail aset.
2. **Mengajukan peminjaman**: isi identitas, kegiatan, aset, jumlah, jadwal, dan dokumen; periksa ringkasan sebelum mengirim.
3. **Menunggu keputusan**: ID unit pilihan muncul di detail pengajuan. Selama menunggu, stok tidak berkurang dan unit tidak dikunci. Pengelola memvalidasi kembali ID unit saat memproses pengajuan.
4. **Memantau status**: lihat status dan catatan Pengelola pada menu Peminjaman. Gunakan aset setelah pengajuan disetujui.
5. **Mengembalikan aset**: kembalikan aset tepat waktu dan tunjukkan QR peminjaman yang disetujui. Pengelola memindai QR dan memeriksa kondisi; aset baik kembali tersedia, sedangkan aset rusak langsung masuk Maintenance.
6. **Melaporkan kerusakan bila perlu**: jika menemukan kerusakan sebelum pengembalian, ajukan laporan melalui menu Pengaduan. Laporan menunggu persetujuan Pengelola sebelum unit masuk Maintenance.
7. **Memberi testimoni**: kirim testimoni setelah proses peminjaman selesai.

## UML — Use Case Peminjam

```plantuml
@startuml
left to right direction
actor Peminjam
rectangle "FAMS" {
  usecase "Cari dan lihat detail aset" as UC1
  usecase "Ajukan peminjaman" as UC2
  usecase "Isi data dan dokumen" as UC3
  usecase "Periksa ringkasan pengajuan" as UC4
  usecase "Pantau status dan catatan" as UC5
  usecase "Tunjukkan QR saat\nmengembalikan aset" as UC6
  usecase "Ajukan pengaduan\nkerusakan" as UC7
  usecase "Kirim testimoni" as UC8
}
Peminjam --> UC1
Peminjam --> UC2
UC2 .> UC3 : <<include>>
UC2 .> UC4 : <<include>>
Peminjam --> UC5
Peminjam --> UC6
Peminjam --> UC7
Peminjam --> UC8
@enduml
```

## UML — Activity Diagram Peminjam

```plantuml
@startuml
start
:Cari atau filter katalog aset;
:Periksa status, kondisi,\nlokasi, dan detail aset;
:Isi identitas, kegiatan, aset,\njumlah, jadwal, dan dokumen;
:Periksa ringkasan;
:Kirim pengajuan;
:Pantau status dan catatan\npada menu Peminjaman;
if (Pengajuan disetujui?) then (Ya)
  :Gunakan aset sesuai jadwal;
  if (Menemukan kerusakan sebelum kembali?) then (Ya)
    :Ajukan laporan melalui Pengaduan;
    :Tunggu keputusan Pengelola;
  endif
  :Kembalikan aset tepat waktu;
  :Tunjukkan QR peminjaman\nkepada Pengelola;
  :Pengelola memindai QR dan\nmemeriksa kondisi aset;
  :Kirim testimoni setelah\nproses peminjaman selesai;
else (Tidak)
  :Baca status dan catatan Pengelola;
endif
stop
@enduml
```
