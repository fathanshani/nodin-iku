# Nota Dinas IKU (Next.js)
Default: **tanpa backend**. Nota Dinas digambar di browser (`lib/nota.ts`) mengikuti geometri `public/template/nodin.docx` (A4, margin 1", Arial, tabel/kolom sama), lalu digabung dengan lampiran (pdf-lib) menjadi satu PDF.

    npm install && npm run dev

Opsional (fidelitas DOCX asli): set `NEXT_PUBLIC_SERVER_CONVERT=true` dan pasang LibreOffice; template DOCX diisi lalu dikonversi di `/api/convert`. Bila gagal, otomatis kembali ke nota buatan browser. Cek status: `/api/convert`.
Bila template diubah, sesuaikan `lib/nota.ts` (posisi/ukuran) atau gunakan mode server.


## Satker (UPT, Direktorat, Sekretariat)
`lib/data.ts` memuat dua jenis format IKU:
- **UPT** (23 satker): 18 IKU, kolom Periode, semua lampiran wajib.
- **Direktorat (PSDI, KAPI, KP, PPN, UPI) & Sekretariat**: daftar IKU dari `IKU_direktorat_2026.xlsx` (kode, satuan, target awal). Tanpa kolom Periode. Lampiran wajib hanya untuk IKU bertanda `dd: true` (yang punya baris "Data Dukung" di Excel); IKU lain boleh diunggah opsional.
Mengubah target/daftar IKU: edit `DIR_ITEMS` di `lib/data.ts`. Template Word memakai `<<Nama_UPT>>` atau `<<Nama_Satker>>` untuk nama satker.
