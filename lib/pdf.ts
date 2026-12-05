import { PDFDocument, StandardFonts, rgb, PDFFont } from "pdf-lib";
import { Form, FilesMap, satkerOf, itemsOf, fmtDate } from "./data";

async function toJpeg(b: Blob) {
  const bm = await createImageBitmap(b), c = document.createElement("canvas"); c.width = bm.width; c.height = bm.height;
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0);
  return { bytes: Uint8Array.from(atob(c.toDataURL("image/jpeg", 0.9).split(",")[1]), (ch) => ch.charCodeAt(0)), w: c.width, h: c.height };
}
function wrap(t: string, font: PDFFont, size: number, max: number) {
  const out: string[] = []; let cur = "";
  t.split(" ").forEach((w) => { const n = cur ? cur + " " + w : w; if (font.widthOfTextAtSize(n, size) > max && cur) { out.push(cur); cur = w; } else cur = n; });
  if (cur) out.push(cur); return out;
}

/** notaPdf = hasil konversi template DOCX; bila null, hanya lampiran yang digabung. */
export async function generatePdf(f: Form, files: FilesMap, notaPdf: ArrayBuffer | null, onProgress?: (i: number) => void): Promise<{ bytes: Uint8Array; name: string }> {
  const sk = satkerOf(f)!, nm = sk.full, items = itemsOf(f), out = await PDFDocument.create();
  if (notaPdf) { const n = await PDFDocument.load(notaPdf); (await out.copyPages(n, n.getPageIndices())).forEach((p) => out.addPage(p)); }
  const fR = await out.embedFont(StandardFonts.Helvetica), fB = await out.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= items.length; i++) {
    onProgress?.(i);
    // Lampiran opsional (tidak diunggah & tidak wajib) -> tanpa halaman sampul.
    const it = items[i - 1], list = files[it.id] ?? [];
    if (!list.length && !it.dd) continue;
    const p = out.addPage([595.28, 841.89]); let y = 790;
    p.drawText("Lampiran Nota Dinas", { x: 56, y, size: 12, font: fB }); y -= 18;
    p.drawText("Nomor", { x: 56, y, size: 12, font: fR }); p.drawText(": " + f.no, { x: 130, y, size: 12, font: fR }); y -= 18;
    p.drawText("Tanggal", { x: 56, y, size: 12, font: fR }); p.drawText(": " + fmtDate(f.tgl), { x: 130, y, size: 12, font: fR });
    p.drawText(`DATA DUKUNG IKU ${i}`, { x: 56, y: y - 30, size: 18, font: fB });
    wrap(it.name, fR, 12, 480).forEach((l, k) => p.drawText(l, { x: 56, y: y - 54 - k * 16, size: 12, font: fR, color: rgb(0.3, 0.3, 0.3) }));
    for (const file of list) {
      if (file.type === "application/pdf") {
        const src = await PDFDocument.load(await file.blob.arrayBuffer(), { ignoreEncryption: true });
        (await out.copyPages(src, src.getPageIndices())).forEach((x) => out.addPage(x));
      } else {
        const im = await toJpeg(file.blob), emb = await out.embedJpg(im.bytes), pg = out.addPage([595.28, 841.89]);
        const m = 36, s = Math.min((595.28 - 2 * m) / im.w, (841.89 - 2 * m) / im.h, 1.5), w = im.w * s, h = im.h * s;
        pg.drawImage(emb, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
      }
    }
  }
  return { bytes: await out.save(), name: `Capaian IKU Triwulan ${f.tw} - ${nm}${notaPdf ? "" : " (Lampiran)"}.pdf` };
}