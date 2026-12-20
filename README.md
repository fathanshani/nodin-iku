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

## Tema & gambar
Tema (terang/gelap) ada di `app/globals.css` (variabel warna) dan kerangka halaman di `components/AppShell.tsx` (dipakai halaman pengguna, admin, dan login).
Gambar bawaan berupa SVG pengganti di `public/theme/` — **timpa dengan gambar Anda memakai nama berkas yang sama**:
- `logo.svg` (logo di header; ganti dengan logo resmi, mis. `logo.png` lalu ubah `src` di AppShell)
- `header-art.svg` (latar header), `hero-art.svg` (banner), `wave-bg.svg` (gelombang di dasar halaman)
Bila formatnya berbeda (png/jpg/webp), ubah tiga URL di bagian atas `app/globals.css` (`--img-header`, `--img-hero`, `--img-wave`). Mode gelap otomatis meredupkan gambar.

## ON/OFF per IKU
Setiap baris IKU punya saklar ON/OFF (default ON). IKU yang ON wajib Target dan lampiran (PDF); IKU yang OFF tidak muncul di nota (PDF/Word), tidak dibuatkan sampul/lampiran, dan tidak dihitung pada "Dari total N IKU". Nomor di nota otomatis berurutan dari IKU yang ON. Status ON/OFF tersimpan di draf browser. Kolom "Wajib lampiran" di admin tidak lagi dipakai formulir pengguna.
