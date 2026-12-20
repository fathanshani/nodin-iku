import type { Config } from "./config";
import DEFAULT from "./default-config.json";

// Tipe runtime (dipakai UI, nota, Word, PDF). Dibentuk dari Config lewat compile().
export type Item = { id: string; kode?: string; name: string; sat: string; per?: string; target?: string; dd: boolean };
export type Profile = { key: string; hasPer: boolean; items: Item[] };
export type Satker = { id: string; n: string; group: "UPT" | "DIT" | "SET"; j: string; k?: string; p?: string; full: string; profile: string; to: string; self?: string };
/** t / c / lampiran memakai id IKU (stabil), bukan nomor urut. satker = id satker. */
export type Form = { tw: string; satker: string; no: string; tgl: string; kat: string; t: Record<string, string>; c: Record<string, string>;
  /** id IKU yang dimatikan (OFF). Default semua ON; IKU OFF tidak masuk nota dinas, lampiran, maupun hitungan. */ off: Record<string, boolean> };
export type StoredFile = { name: string; type: string; blob: Blob };
export type FilesMap = Record<string, StoredFile[]>;
export const EMPTY: Form = { tw: "", satker: "", no: "", tgl: "", kat: "", t: {}, c: {}, off: {} };

/** Konfigurasi bawaan (cadangan bila server/database tidak bisa dijangkau). Isinya sama dengan data awal di Supabase. */
export const DEFAULT_CONFIG = DEFAULT as unknown as Config;

type Runtime = { profiles: Record<string, Profile>; satker: Satker[]; tembusan: string[] };

/** Ubah Config (bentuk database) ke bentuk runtime. Hanya IKU dan satker yang aktif yang ikut. */
export function compile(cfg: Config): Runtime {
  const profiles: Record<string, Profile> = {};
  for (const p of cfg.profiles) {
    profiles[p.key] = {
      key: p.key,
      hasPer: p.hasPeriode,
      items: p.items.filter((it) => it.aktif).map((it): Item => ({
        id: it.id, kode: it.kode ?? undefined, name: it.nama, sat: it.satuan,
        per: it.periode ?? undefined, target: it.targetAwal ?? undefined, dd: it.wajibLampiran,
      })),
    };
  }
  const satker = cfg.satker.filter((s) => s.aktif).map((s): Satker => ({
    id: s.id, n: s.nama, group: s.kelompok, j: s.jenis, k: s.kabKota ?? undefined, p: s.provinsi ?? undefined,
    full: s.namaLengkap, profile: s.profile, to: s.penerima, self: s.tembusanTanpa ?? undefined,
  }));
  return { profiles, satker, tembusan: cfg.tembusan };
}

// Konfigurasi aktif. Dimulai dari data bawaan (server dan browser sama, jadi tidak ada hydration mismatch),
// lalu diganti oleh applyConfig() setelah konfigurasi dari cache/server berhasil dimuat.
let RT: Runtime = compile(DEFAULT_CONFIG);
export const applyConfig = (cfg: Config) => { RT = compile(cfg); };
export const getSatker = () => RT.satker;
export const getProfiles = () => RT.profiles;

export const satkerOf = (f: Form): Satker | null => (f.satker !== "" ? RT.satker.find((s) => s.id === f.satker) ?? null : null);
export const profileOf = (f: Form): Profile => RT.profiles[satkerOf(f)?.profile ?? ""] ?? Object.values(RT.profiles)[0];
export const itemsOf = (f: Form): Item[] => (satkerOf(f) ? profileOf(f).items : []);
/** IKU yang aktif (ON) untuk dilaporkan: dasar untuk nota, Word, dan PDF. */
export const onItemsOf = (f: Form): Item[] => itemsOf(f).filter((it) => !f.off[it.id]);
/** Target awal (isian bawaan) per id IKU untuk sebuah profil. */
export const defaultTargets = (profile: string): Record<string, string> =>
  Object.fromEntries((RT.profiles[profile]?.items ?? []).filter((it) => it.target).map((it) => [it.id, it.target as string]));

/** Tembusan: daftar standar, tanpa penerima surat itu sendiri (untuk Direktorat/Sekretariat). */
export const tembusanOf = (s: Satker) => RT.tembusan.filter((x) => x !== s.self);

// ---------- Migrasi draf lama (kunci berupa nomor urut) ----------
// Draf lama menyimpan satker sebagai indeks daftar bawaan dan Target/Capaian/lampiran menurut nomor urut IKU.
export const legacySatkerId = (idx: string): string => DEFAULT_CONFIG.satker[+idx]?.id ?? "";
export const legacyItemIds = (satkerId: string): string[] => {
  const s = DEFAULT_CONFIG.satker.find((x) => x.id === satkerId);
  return DEFAULT_CONFIG.profiles.find((p) => p.key === s?.profile)?.items.map((i) => i.id) ?? [];
};

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const fmtDate = (v: string) => { if (!v) return ""; const [y, m, d] = v.split("-"); return `${+d} ${BULAN[+m - 1]} ${y}`; };

export function pn(s?: string): number | null {
  s = String(s ?? "").trim(); if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s); return isNaN(n) ? null : n;
}
export const fmt = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
export function pctNum(f: Form, it: Item): number | null { const t = pn(f.t[it.id]), c = pn(f.c[it.id]); return t && c !== null ? Math.round((c / t) * 100) : null; }
export const pct = (f: Form, it: Item) => { const p = pctNum(f, it); return p === null ? "-" : p + "%"; };

/** Mode development: Target & lampiran TIDAK wajib (memudahkan testing). Di production wajib.
 *  Paksa lewat env: NEXT_PUBLIC_SKIP_VALIDATION=true|false */
export const RELAX = process.env.NEXT_PUBLIC_SKIP_VALIDATION
  ? process.env.NEXT_PUBLIC_SKIP_VALIDATION === "true"
  : process.env.NODE_ENV !== "production";

/** Tahun nota: otomatis dari Tanggal Surat; bila belum diisi, tahun berjalan. */
export const yearOf = (f: Form) => (f.tgl ? f.tgl.slice(0, 4) : String(new Date().getFullYear()));