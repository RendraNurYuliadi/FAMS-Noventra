# User Flow Pengelola FAMS

Dokumen ini merangkum alur kerja Pengelola berdasarkan [Panduan Pengelola FAMS](../public/docs/fams-manager-guide.md).

## Alur kerja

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

## UML — Use Case Pengelola

```plantuml
@startuml
left to right direction
actor Pengelola
rectangle "FAMS" {
  usecase "Periksa kesiapan dan\nketersediaan aset" as UC1
  usecase "Verifikasi pengajuan\npeminjaman" as UC2
  usecase "Setujui atau tolak\npengajuan dengan catatan" as UC3
  usecase "Validasi ulang ID unit\nsaat persetujuan" as UC4
  usecase "Pindai QR peminjaman\ndan terima pengembalian" as UC5
  usecase "Periksa kondisi aset" as UC6
  usecase "Tinjau pengaduan\nkerusakan" as UC7
  usecase "Jadwalkan dan perbarui\nprogres pemeliharaan" as UC8
}
Pengelola --> UC1
Pengelola --> UC2
Pengelola --> UC3
UC3 .> UC4 : <<include>>
Pengelola --> UC5
Pengelola --> UC6
Pengelola --> UC7
Pengelola --> UC8
@enduml
```

## UML — Activity Diagram Pengelola

```plantuml
@startuml
start
:Periksa katalog, kondisi,\nlokasi, dan ketersediaan aset;
:Buka pengajuan dan verifikasi\nidentitas, aset, jumlah, tujuan,\njadwal, serta dokumen;
if (Setujui pengajuan?) then (Ya)
  :Validasi ulang ID unit pilihan;
  if (ID unit valid?) then (Ya)
    :Ubah status unit menjadi\nDiproses Peminjam;
  else (Tidak)
    :Tolak pengajuan dan beri catatan;
  endif
else (Tidak)
  :Tolak pengajuan dan beri catatan;
endif
:Terima aset fisik dan pindai\nQR peminjaman yang disetujui;
:Ubah status menjadi\nPemeriksaan Pengembalian;
if (Kondisi aset?) then (Baik)
  :Ubah status menjadi Tersedia;
else (Rusak ringan/berat)
  :Masukkan langsung ke Maintenance;
  :Tetapkan jadwal perbaikan;
  :Perbarui progres hingga siap digunakan;
endif
if (Ada pengaduan peminjam?) then (Ya)
  :Tinjau laporan kerusakan;
  if (Pengaduan disetujui?) then (Ya)
    :Kurangi stok dan masukkan unit\nke Maintenance;
  else (Tidak)
    :Pengaduan tidak mengubah stok\natau status unit;
  endif
endif
stop
@enduml
```
