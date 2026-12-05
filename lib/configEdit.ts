import type { Config, IkuItem, ProfileCfg, SatkerCfg } from "./config";

/** Fungsi pengubah konfigurasi draf (dijalankan pada salinan, lalu disimpan sebagai state baru). */
export type Edit = (fn: (c: Config) => void) => void;

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Id IKU baru: <profil>-NN, belum dipakai di profil itu. Id tidak pernah berubah setelah dibuat. */
export function nextItemId(p: ProfileCfg): string {
  const prefix = slug(p.key) || "iku", used = new Set(p.items.map((i) => i.id));
  let n = p.items.length + 1;
  while (used.has(`${prefix}-${String(n).padStart(2, "0")}`)) n++;
  return `${prefix}-${String(n).padStart(2, "0")}`;
}

/** Id satker baru dari namanya; diberi akhiran -2, -3 bila bentrok. */
export function nextSatkerId(nama: string, list: SatkerCfg[]): string {
  const base = slug(nama) || "satker", used = new Set(list.map((s) => s.id));
  let id = base, n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  return id;
}

/** Geser elemen satu posisi (dir -1 = naik, +1 = turun), langsung pada array. */
export function move<T>(arr: T[], i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
}

/** Ganti nama tembusan; satker yang mengecualikan nama lama ikut diperbarui agar tidak terputus. */
export function renameTembusan(c: Config, i: number, nama: string) {
  const old = c.tembusan[i];
  c.tembusan[i] = nama;
  c.satker.forEach((s) => { if (s.tembusanTanpa === old) s.tembusanTanpa = nama; });
}

const show = (v: unknown) => (typeof v === "boolean" ? (v ? "ya" : "tidak") : v === null || v === undefined || v === "" ? "-" : String(v));
const ITEM_F: [keyof IkuItem, string][] = [["kode", "kode"], ["nama", "nama"], ["satuan", "satuan"], ["periode", "periode"], ["targetAwal", "target awal"], ["wajibLampiran", "wajib lampiran"], ["aktif", "aktif"]];
const SAT_F: [keyof SatkerCfg, string][] = [["nama", "nama"], ["namaLengkap", "nama lengkap"], ["kelompok", "kelompok"], ["jenis", "jenis"], ["kabKota", "kab/kota"], ["provinsi", "provinsi"], ["profile", "profil IKU"], ["penerima", "penerima surat"], ["tembusanTanpa", "dikecualikan dari tembusan"], ["aktif", "aktif"]];
const short = (s: string, n = 45) => (s.length > n ? s.slice(0, n) + "…" : s);

/** Ringkasan perubahan dari konfigurasi a (lama) ke b (baru), dalam kalimat singkat. */
export function diffConfig(a: Config, b: Config): string[] {
  const out: string[] = [];
  const pa = new Map(a.profiles.map((p) => [p.key, p])), pb = new Map(b.profiles.map((p) => [p.key, p]));
  for (const k of pb.keys()) if (!pa.has(k)) out.push(`Profil baru: ${k}`);
  for (const k of pa.keys()) if (!pb.has(k)) out.push(`Profil dihapus: ${k}`);
  for (const [k, np] of pb) {
    const op = pa.get(k); if (!op) continue;
    if (op.hasPeriode !== np.hasPeriode) out.push(`Profil ${k}: kolom Periode ${show(op.hasPeriode)} → ${show(np.hasPeriode)}`);
    const oi = new Map(op.items.map((i) => [i.id, i])), ni = new Map(np.items.map((i) => [i.id, i]));
    for (const [id, it] of ni) {
      const o = oi.get(id);
      if (!o) { out.push(`${k}: IKU baru "${short(it.nama)}"`); continue; }
      for (const [f, label] of ITEM_F) if (o[f] !== it[f]) out.push(`${k} / ${it.kode ?? short(it.nama, 30)} — ${label}: ${short(show(o[f]))} → ${short(show(it[f]))}`);
    }
    for (const [id, it] of oi) if (!ni.has(id)) out.push(`${k}: IKU dihapus "${short(it.nama)}"`);
    const common = (x: IkuItem[], other: Map<string, IkuItem>) => x.filter((i) => other.has(i.id)).map((i) => i.id).join(",");
    if (common(op.items, ni) !== common(np.items, oi)) out.push(`${k}: urutan IKU berubah`);
  }
  const sa = new Map(a.satker.map((s) => [s.id, s])), sb = new Map(b.satker.map((s) => [s.id, s]));
  for (const [id, s] of sb) {
    const o = sa.get(id);
    if (!o) { out.push(`Satker baru: ${s.nama}`); continue; }
    for (const [f, label] of SAT_F) if (o[f] !== s[f]) out.push(`Satker ${s.nama} — ${label}: ${short(show(o[f]))} → ${short(show(s[f]))}`);
  }
  for (const [id, s] of sa) if (!sb.has(id)) out.push(`Satker dihapus: ${s.nama}`);
  a.tembusan.filter((t) => !b.tembusan.includes(t)).forEach((t) => out.push(`Tembusan dihapus: ${t}`));
  b.tembusan.filter((t) => !a.tembusan.includes(t)).forEach((t) => out.push(`Tembusan baru: ${t}`));
  if (out.every((l) => !l.startsWith("Tembusan")) && a.tembusan.join("|") !== b.tembusan.join("|")) out.push("Urutan tembusan berubah");
  return out;
}