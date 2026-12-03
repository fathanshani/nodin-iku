import { jsPDF } from "jspdf";
import { IKU, UPT, Form, fullName, fmtDate, pn, fmt, pct, yearOf } from "./data";

/**
 * Nota Dinas digambar langsung (vektor) mengikuti geometri template nodin.docx:
 * A4, margin 1", Arial (Helvetica), 14/16/12 pt, tabel 10 pt dengan lebar kolom & header abu-abu yang sama.
 * Berjalan 100% di browser — tidak butuh server/LibreOffice.
 */
const PW = 595.28, ML = 72, MR = 523.28, BOT = 769.9, ASC = 0.792;
const X = [89.9, 117, 240, 286.5, 361.4, 413.2, 465.7, 522]; // batas kolom tabel
const PAD = 5.4, LH_S = 15.85, LH_L = 15.85, TOP1 = 74.1;

export function buildNota(f: Form): ArrayBuffer {
  const d = new jsPDF({ unit: "pt", format: "a4" });
  const nm = fullName(UPT[+f.upt]), tw = "Triwulan " + f.tw, yr = yearOf(f);
  const set = (s: number, b = false) => { d.setFont("helvetica", b ? "bold" : "normal"); d.setFontSize(s); };
  const txt = (s: string, x: number, top: number, size: number, o?: { align?: "center" | "right" }) => d.text(s, x, top + ASC * size, o);
  const hline = (y: number, w: number, x1 = ML, x2 = MR) => { d.setLineWidth(w); d.setDrawColor(0); d.line(x1, y, x2, y); };
  const page = () => { d.addPage(); return TOP1; };

  /** Paragraf rata kiri-kanan; kembalikan top baris terakhir. */
  function para(s: string, xFirst: number, xRest: number, top: number, lh: number, size = 12): number {
    set(size);
    const sw = d.getTextWidth(" "), words = s.split(" "), lines: string[][] = [[]];
    let cur = 0;
    for (const w of words) {
      const avail = (lines.length === 1 ? MR - xFirst : MR - xRest), ww = d.getTextWidth(w);
      const L = lines[lines.length - 1];
      if (L.length && cur + sw + ww > avail) { lines.push([w]); cur = ww; } else { cur = L.length ? cur + sw + ww : ww; L.push(w); }
    }
    lines.forEach((L, i) => {
      if (top + lh > BOT) top = page();
      const x = i === 0 ? xFirst : xRest, avail = MR - x;
      if (i < lines.length - 1 && L.length > 1) {
        const sum = L.reduce((a, w) => a + d.getTextWidth(w), 0), gap = (avail - sum) / (L.length - 1);
        let cx = x; L.forEach((w) => { txt(w, cx, top, size); cx += d.getTextWidth(w) + gap; });
      } else txt(L.join(" "), x, top, size);
      if (i < lines.length - 1) top += lh;
    });
    return top;
  }

  // ---- Kop ----
  set(14, true); txt("KEMENTERIAN KELAUTAN DAN PERIKANAN", PW / 2, TOP1, 14, { align: "center" });
  set(16); txt("DIREKTORAT JENDERAL PERIKANAN TANGKAP", PW / 2, 92.9, 16, { align: "center" });
  hline(119.6, 4.5, 72, 523.2);
  set(14); txt("NOTA DINAS", PW / 2, 133.2, 14, { align: "center" });
  set(12); txt("Nomor " + f.no, PW / 2, 151.3, 12, { align: "center" });

  // ---- Yth / Dari / Hal / Lampiran / Tanggal ----
  const fld: [string, string][] = [["Yth.", "Kepala " + nm], ["Dari", "Ketua Tim Kerja Dukungan Manajemen"], ["Hal", `Laporan Capaian Indikator Kinerja ${tw} Tahun ${yr}`], ["Lampiran", "1 (satu) berkas"], ["Tanggal", fmtDate(f.tgl)]];
  let y = 182.7;
  fld.forEach(([a, b]) => {
    set(12); txt(a, ML, y, 12); txt(":", 135.1, y, 12);
    const ls: string[] = d.splitTextToSize(b, MR - 141.7);
    ls.forEach((l, j) => { txt(l, 141.7, y, 12); if (j < ls.length - 1) y += LH_S; });
    y += LH_S;
  });

  // Pemisah Kop dengan Pembuka
  hline(y + 5.5, 1, 72, 523.2);

  // ---- Pembuka & butir 1 ----
  const have = IKU.filter((_, k) => pn(f.c[k + 1]) !== null).length;
  y = para(`Dalam rangka pelaksanaan kegiatan dan anggaran ${nm} ${tw} Tahun ${yr}, bersama ini dengan hormat kami laporkan hal-hal sebagai berikut:`, 100.35, ML, y + 16.05, LH_S);
  y += 21.8; set(12); txt("1.", ML, y, 12);
  y = para(`Dari total 18 Indikator Kinerja (IKU), terdapat ${have} IKU yang telah memiliki capaian pada ${tw}, serta ${18 - have} IKU yang belum dilakukan pengukuran karena belum memasuki periode pengukuran. Adapun pencapaian IKU tersebut dirinci sebagai berikut:`, 90, 90, y, LH_L);

  // ---- Tabel ----
  const head = [["No"], ["Indikator Kinerja (IKU)"], ["Satuan"], ["Periode", "Pengukuran"], ["Target"], ["Capaian"], ["%", "Capaian"]];
  const header = (T: number) => {
    d.setFillColor(217, 217, 217); d.rect(X[0], T, X[7] - X[0], 23.5, "F");
    set(10, true);
    head.forEach((h, c) => { const cx = (X[c] + X[c + 1]) / 2; h.forEach((l, k) => txt(l, cx, T + (h.length === 2 ? 2 + k * 11.5 : 7.7), 10, { align: "center" })); });
    hline(T, 0.5, X[0], X[7]); hline(T + 23.5, 0.5, X[0], X[7]);
    d.setLineWidth(0.5); X.forEach((x) => d.line(x, T, x, T + 23.5));
    return T + 23.5;
  };
  let T = y + 24.1, R = header(T);
  set(10);
  IKU.forEach((r, k) => {
    const i = k + 1, t = pn(f.t[i]), c = pn(f.c[i]);
    const cells = [String(i), r[0], r[1], r[2], t === null ? "-" : fmt(t), c === null ? "-" : fmt(c), pct(f, i)];
    set(10);
    const wrapped = cells.map((s, ci) => d.splitTextToSize(s, X[ci + 1] - X[ci] - 2 * PAD - (ci === 1 ? 1.7 : 0)) as string[]);
    const n = Math.max(...wrapped.map((w) => w.length)), h = n * 11.5 + 4;
    if (R + h > BOT) { d.addPage(); T = 72; R = header(T); set(10); }

    wrapped.forEach((ls, ci) => {
      // Posisi vertikal tetap di tengah (middle) untuk semua kolom
      const startY = R + (h - ls.length * 11.5) / 2 + 0.75;

      let xPos: number;
      let opt: { align?: "center" | "right" } | undefined;

      if (ci === 0) {
        xPos = (X[ci] + X[ci + 1]) / 2;
        opt = { align: "center" };
      } else if (ci >= 4) {
        xPos = X[ci + 1] - PAD;
        opt = { align: "right" };
      } else {
        xPos = X[ci] + PAD;
        opt = undefined;
      }

      ls.forEach((l, j) => {
        const top = startY + j * 11.5;
        txt(l, xPos, top, 10, opt);
      });
    });

    hline(R + h, 0.5, X[0], X[7]);
    d.setLineWidth(0.5);
    X.forEach((x) => d.line(x, R, x, R + h));
    R += h;
  });

  // ---- Butir 2, penutup, tanda tangan, tembusan ----
  y = R + 24.1; if (y + LH_L > BOT) y = page();
  set(12); txt("2.", ML, y, 12);
  y = para(`Data dukung capaian indikator kinerja ${nm} ${tw} tahun ${yr} sebagaimana terlampir.`, 93.3, 93.3, y, LH_L);
  y = para("Demikian kami laporkan dan mohon arahan lebih lanjut. Atas perhatiannya kami ucapkan terima kasih.", 100.35, ML, y + 21.8, LH_S);
  y += 96.7; if (y + 14 * 8 > BOT) y = page();
  set(12); txt(f.kat, 355.6, y, 12);
  y += LH_S; txt("Tembusan:", ML, y, 12); y += LH_S;
  ["Sekretaris Ditjen Perikanan Tangkap", "Direktur Kepelabuhanan Perikanan", "Direktur Pengelolaan Sumber Daya Ikan", "Direktur Kapal Perikanan dan Alat Penangkapan Ikan", "Direktur Usaha Penangkapan Ikan", "Direktur Perlindungan dan Pemberdayaan Nelayan"].forEach((s, k) => {
    txt(`${k + 1}.`, ML, y, 12); txt(s, 93.4, y, 12); y += LH_L;
  });
  return d.output("arraybuffer");
}
