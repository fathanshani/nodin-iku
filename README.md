# Nota Dinas IKU (Next.js)
Default: **tanpa backend**. Nota Dinas digambar di browser (`lib/nota.ts`) mengikuti geometri `public/template/nodin.docx` (A4, margin 1", Arial, tabel/kolom sama), lalu digabung dengan lampiran (pdf-lib) menjadi satu PDF.

    npm install && npm run dev

Opsional (fidelitas DOCX asli): set `NEXT_PUBLIC_SERVER_CONVERT=true` dan pasang LibreOffice; template DOCX diisi lalu dikonversi di `/api/convert`. Bila gagal, otomatis kembali ke nota buatan browser. Cek status: `/api/convert`.
Bila template diubah, sesuaikan `lib/nota.ts` (posisi/ukuran) atau gunakan mode server.

