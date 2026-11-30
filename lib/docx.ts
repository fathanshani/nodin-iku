import JSZip from "jszip";
import { IKU, UPT, Form, fullName, fmtDate, pn, fmt, pct } from "./data";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Isi placeholder <<...>> pada template .docx tanpa mengubah format/font aslinya. */
export async function fillTemplate(f: Form): Promise<Uint8Array> {
  const res = await fetch("/template/nodin.docx");
  if (!res.ok) throw new Error("Template nodin.docx tidak ditemukan");
  const zip = await JSZip.loadAsync(await res.arrayBuffer());
  let xml = await zip.file("word/document.xml")!.async("string");

  const nm = fullName(UPT[+f.upt]), tw = "Triwulan " + f.tw;
  const have = IKU.filter((_, k) => pn(f.c[k + 1]) !== null).length;
  const v: Record<string, string> = {
    No_Surat: f.no, Nama_UPT: nm, Triwulan: tw, Tgl_Surat: fmtDate(f.tgl),
    Memiliki_Capaian: String(have), Belum_Capaian: String(18 - have), Nama_Katimja_Dukman: f.kat,
  };
  IKU.forEach((_, k) => {
    const i = k + 1, t = pn(f.t[i]), c = pn(f.c[i]);
    v[`IKU${i}_Target`] = t === null ? "-" : fmt(t);
    v[`IKU${i}_Capaian`] = c === null ? "-" : fmt(c);
    v[`IKU${i}_%Capaian`] = pct(f, i);
  });
  for (const [k, val] of Object.entries(v)) xml = xml.split(`&lt;&lt;${k}&gt;&gt;`).join(esc(val));

  zip.file("word/document.xml", xml);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
