# Nota Dinas IKU (Next.js)
Template Nota Dinas: `public/template/nodin.docx` (placeholder `<<...>>`, ganti file ini untuk mengubah format; nama placeholder jangan diubah).

Alur: form -> isi template DOCX di browser (JSZip) -> POST /api/convert (LibreOffice, stateless, file sementara dihapus) -> PDF nota + sampul & lampiran per IKU digabung di browser (pdf-lib) -> unduh.

## Lokal
Install LibreOffice (perintah `soffice` harus ada di PATH, atau set `SOFFICE_PATH`), lalu:
    npm install && npm run dev
Tanpa LibreOffice, aplikasi tetap jalan: yang terunduh adalah Nota Dinas .docx + PDF lampiran terpisah.

## Produksi (Docker / VPS)
    docker build -t nodin-iku . && docker run -p 3000:3000 nodin-iku
Catatan: Vercel/serverless tidak menyediakan LibreOffice, gunakan Docker/VPS/Cloud Run.

## Windows
Buat `.env.local`:
    SOFFICE_PATH="C:\\Program Files\\LibreOffice\\program\\soffice.exe"
lalu restart `npm run dev`. Bila masih terpisah, lihat pesan `[convert] gagal` di terminal.
