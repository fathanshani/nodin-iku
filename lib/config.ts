// Skema konfigurasi master + validasi. Dipakai klien, /api/config, dan /api/admin/config.
export const PERIODE = ["Triwulanan", "Semesteran", "Tahunan"] as const;
export type Periode = (typeof PERIODE)[number];

export type IkuItem = {
  id: string;               // stabil, tidak berubah walau urutan digeser (mis. "upt-03")
  kode: string | null;      // mis. "IKSK.01"
  nama: string;
  satuan: string;
  periode: Periode | null;
  targetAwal: string | null; // string agar format "86,5" tetap
  wajibLampiran: boolean;
  aktif: boolean;
};
export type ProfileCfg = { key: string; nama: string; hasPeriode: boolean; items: IkuItem[] };
export type SatkerCfg = {
  id: string; nama: string; namaLengkap: string;
  kelompok: "UPT" | "DIT" | "SET"; jenis: string;
  kabKota: string | null; provinsi: string | null;
  profile: string;          // harus cocok dengan ProfileCfg.key
  penerima: string;
  tembusanTanpa: string | null; // nama tembusan yang dikecualikan
  aktif: boolean;
};
export type Config = { profiles: ProfileCfg[]; satker: SatkerCfg[]; tembusan: string[] };
export type ConfigRow = { id: number; data: Config; note: string | null; created_at: string };

const MAX_NAMA = 200;
const ANGKA = /^-?\d+([.,]\d+)?$/;

/** Mengembalikan daftar pesan error; kosong = valid. */
export function validateConfig(c: unknown): string[] {
  const err: string[] = [];
  const o = c as Config;
  if (!o || !Array.isArray(o.profiles) || !Array.isArray(o.satker) || !Array.isArray(o.tembusan)) return ["Struktur konfigurasi tidak valid"];

  const profKeys = new Set<string>();
  for (const p of o.profiles) {
    if (!p.key?.trim()) err.push("Profil tanpa key");
    if (profKeys.has(p.key)) err.push(`Key profil ganda: ${p.key}`);
    profKeys.add(p.key);
    const ids = new Set<string>(), kodes = new Set<string>();
    for (const it of p.items ?? []) {
      const w = `${p.key} / ${it.kode ?? it.nama?.slice(0, 20)}`;
      if (!it.id) err.push(`${w}: id kosong`);
      if (ids.has(it.id)) err.push(`${w}: id ganda (${it.id})`);
      ids.add(it.id);
      if (it.kode) { if (kodes.has(it.kode)) err.push(`${w}: kode ganda`); kodes.add(it.kode); }
      if (!it.nama?.trim()) err.push(`${w}: nama kosong`);
      if ((it.nama ?? "").length > MAX_NAMA) err.push(`${w}: nama > ${MAX_NAMA} karakter`);
      if (!it.satuan?.trim()) err.push(`${w}: satuan kosong`);
      if (it.periode !== null && !PERIODE.includes(it.periode as Periode)) err.push(`${w}: periode tidak valid`);
      if (it.targetAwal !== null && it.targetAwal !== "" && !ANGKA.test(it.targetAwal)) err.push(`${w}: target bukan angka`);
      if (typeof it.wajibLampiran !== "boolean" || typeof it.aktif !== "boolean") err.push(`${w}: flag bukan boolean`);
    }
    if (!(p.items ?? []).some((i) => i.aktif)) err.push(`Profil ${p.key}: minimal 1 IKU aktif`);
  }

  const sIds = new Set<string>();
  for (const s of o.satker) {
    if (!s.id) err.push("Satker tanpa id");
    if (sIds.has(s.id)) err.push(`Id satker ganda: ${s.id}`);
    sIds.add(s.id);
    if (!s.nama?.trim() || !s.penerima?.trim()) err.push(`Satker ${s.id}: nama/penerima kosong`);
    if (!profKeys.has(s.profile)) err.push(`Satker ${s.id}: profil "${s.profile}" tidak ada`);
    if (!["UPT", "DIT", "SET"].includes(s.kelompok)) err.push(`Satker ${s.id}: kelompok tidak valid`);
  }
  if (o.tembusan.some((t) => !String(t).trim())) err.push("Ada tembusan kosong");
  return err;
}