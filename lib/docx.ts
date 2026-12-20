import JSZip from "jszip";
import { Form, Satker, satkerOf, onItemsOf, profileOf, tembusanOf, fmtDate, pn, fmt, pct, yearOf, DEFAULT_CONFIG } from "./data";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const els = (n: Element | Document, tag: string) => Array.from(n.getElementsByTagNameNS(W, tag));
const kids = (n: Element, tag: string) => Array.from(n.childNodes).filter((c) => c.nodeType === 1 && (c as Element).localName === tag) as Element[];

function values(f: Form): Record<string, string> {
  const sk = satkerOf(f)!, items = onItemsOf(f), tw = "Triwulan " + f.tw;
  const have = items.filter((it) => pn(f.c[it.id]) !== null).length;
  const v: Record<string, string> = {
    No_Surat: f.no, Nama_UPT: sk.full, Nama_Satker: sk.full, Triwulan: tw, Tahun: yearOf(f), Tgl_Surat: fmtDate(f.tgl),
    Memiliki_Capaian: String(have), Belum_Capaian: String(items.length - have), Nama_Katimja_Dukman: f.kat,
  };
  items.forEach((it, k) => {
    const i = k + 1, t = pn(f.t[it.id]), c = pn(f.c[it.id]);
    v[`IKU${i}_Target`] = t === null ? "-" : fmt(t);
    v[`IKU${i}_Capaian`] = c === null ? "-" : fmt(c);
    v[`IKU${i}_%Capaian`] = pct(f, it);
  });
  return v;
}

/** Ganti teks yang cocok dengan regex (global) dalam satu paragraf, walau Word memecahnya ke beberapa run. */
function rewrite(ts: Element[], re: RegExp, fn: (m: RegExpMatchArray) => string) {
  const full = ts.map((t) => t.textContent || "").join("");
  const ms = [...full.matchAll(re)].reverse(); // dari belakang agar offset awal tetap valid
  for (const m of ms) {
    const s = m.index!, e = s + m[0].length, rep = fn(m);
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

const setCell = (tc: Element, text: string) => {
  const ts = els(tc, "t"); if (!ts.length) return;
  ts[0].textContent = text; ts[0].setAttribute("xml:space", "preserve");
  ts.slice(1).forEach((t) => (t.textContent = ""));
};
const cellW = (tc: Element) => els(tc, "tcW")[0];

/** Bentuk ulang tabel IKU sesuai profil satker: jumlah baris, isi kolom, dan (bila perlu) tanpa kolom Periode. */
function buildTable(doc: Document, f: Form) {
  const items = onItemsOf(f), hasPer = profileOf(f).hasPer;
  const tbl = els(doc, "tbl")[0];
  const rows = kids(tbl, "tr"), header = rows[0], proto = rows[1];
  rows.slice(1).forEach((r) => tbl.removeChild(r));
  const dropPer = (tr: Element) => { const c = kids(tr, "tc"); const w = cellW(c[1]), pw = cellW(c[3]); w.setAttributeNS(W, "w:w", String(+w.getAttributeNS(W, "w")! + +pw.getAttributeNS(W, "w")!)); tr.removeChild(c[3]); };
  if (!hasPer) {
    const g = els(tbl, "gridCol"); g[1].setAttributeNS(W, "w:w", String(+g[1].getAttributeNS(W, "w")! + +g[3].getAttributeNS(W, "w")!)); g[3].parentNode!.removeChild(g[3]);
    dropPer(header);
  }
  items.forEach((it, k) => {
    const i = k + 1, tr = proto.cloneNode(true) as Element;
    if (!hasPer) dropPer(tr);
    const texts = [String(i), it.name, it.sat, ...(hasPer ? [it.per ?? ""] : []), `<<IKU${i}_Target>>`, `<<IKU${i}_Capaian>>`, `<<IKU${i}_%Capaian>>`];
    kids(tr, "tc").forEach((tc, ci) => setCell(tc, texts[ci]));
    tbl.appendChild(tr);
  });
}

/**
 * Bentuk ulang daftar Tembusan sesuai konfigurasi aktif (bisa diubah admin).
 * Paragraf tembusan di template dikenali dari teks bawaannya, lalu diganti salinan paragraf pertama
 * (penomoran otomatis Word ikut menyesuaikan).
 */
function buildTembusan(doc: Document, sk: Satker) {
  const txtOf = (p: Element) => els(p, "t").map((t) => t.textContent || "").join("").trim();
  const old = els(doc, "p").filter((p) => DEFAULT_CONFIG.tembusan.includes(txtOf(p)));
  if (!old.length) return;
  const proto = old[0], parent = proto.parentNode!;
  tembusanOf(sk).forEach((text) => {
    const p = proto.cloneNode(true) as Element;
    p.removeAttribute("w14:paraId"); p.removeAttribute("w14:textId");
    const ts = els(p, "t");
    ts[0].textContent = text; ts[0].setAttribute("xml:space", "preserve");
    ts.slice(1).forEach((t) => (t.textContent = ""));
    parent.insertBefore(p, proto);
  });
  old.forEach((p) => p.parentNode!.removeChild(p));
}

/** Isi template .docx (format & font asli tetap). */
export async function fillDocx(buf: ArrayBuffer, f: Form): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml")!.async("string");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const sk = satkerOf(f)!, v = values(f), N = onItemsOf(f).length;
  buildTable(doc, f);
  // Tembusan: daftar dari konfigurasi; penerima surat sendiri tidak dicantumkan.
  buildTembusan(doc, sk);
  els(doc, "p").forEach((p) => {
    const ts = els(p, "t");
    if (!ts.length) return;
    rewrite(ts, /Kepala <<Nama_UPT>>/g, () => sk.to);
    rewrite(ts, /total 18 Indikator/g, () => `total ${N} Indikator`);
    rewrite(ts, /<<([^<>]+)>>/g, (m) => v[m[1]] ?? "");
  });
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