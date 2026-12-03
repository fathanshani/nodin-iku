import JSZip from "jszip";
import { IKU, UPT, Form, fullName, fmtDate, pn, fmt, pct, yearOf } from "./data";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

function values(f: Form): Record<string, string> {
  const tw = "Triwulan " + f.tw, have = IKU.filter((_, k) => pn(f.c[k + 1]) !== null).length;
  const v: Record<string, string> = {
    No_Surat: f.no, Nama_UPT: fullName(UPT[+f.upt]), Triwulan: tw, Tahun: yearOf(f), Tgl_Surat: fmtDate(f.tgl),
    Memiliki_Capaian: String(have), Belum_Capaian: String(18 - have), Nama_Katimja_Dukman: f.kat,
  };
  IKU.forEach((_, k) => {
    const i = k + 1, t = pn(f.t[i]), c = pn(f.c[i]);
    v[`IKU${i}_Target`] = t === null ? "-" : fmt(t);
    v[`IKU${i}_Capaian`] = c === null ? "-" : fmt(c);
    v[`IKU${i}_%Capaian`] = pct(f, i);
  });
  return v;
}

/** Ganti <<placeholder>> dalam satu paragraf, walau Word memecahnya ke beberapa run (<<, Tahun, >>). */
function fillParagraph(ts: Element[], v: Record<string, string>) {
  const full = ts.map((t) => t.textContent || "").join("");
  if (!full.includes("<<")) return;
  const ms = [...full.matchAll(/<<([^<>]+)>>/g)].reverse(); // dari belakang agar offset awal tetap valid
  for (const m of ms) {
    const s = m.index!, e = s + m[0].length, rep = v[m[1]] ?? "";
    let pos = 0;
    ts.forEach((t) => {
      const txt = t.textContent || "", a = pos, b = pos + txt.length; pos = b;
      if (b <= s || a >= e) return;
      const from = Math.max(s, a) - a, to = Math.min(e, b) - a;
      t.textContent = txt.slice(0, from) + (s >= a && s < b ? rep : "") + txt.slice(to);
      t.setAttribute("xml:space", "preserve");
    });
  }
}

/** Isi template .docx (format & font asli tetap). */
export async function fillDocx(buf: ArrayBuffer, f: Form): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml")!.async("string");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const v = values(f);
  Array.from(doc.getElementsByTagNameNS(W, "p")).forEach((p) => fillParagraph(Array.from(p.getElementsByTagNameNS(W, "t")), v));
  let out = new XMLSerializer().serializeToString(doc);
  if (!out.startsWith("<?xml")) out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + out;
  zip.file("word/document.xml", out);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

export async function fillTemplate(f: Form): Promise<Uint8Array> {
  const res = await fetch("/template/nodin.docx");
  if (!res.ok) throw new Error("Template nodin.docx tidak ditemukan");
  return fillDocx(await res.arrayBuffer(), f);
}
