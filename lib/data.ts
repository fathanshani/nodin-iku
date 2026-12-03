export type Form = { tw: string; upt: string; no: string; tgl: string; kat: string; t: Record<number, string>; c: Record<number, string> };
export type StoredFile = { name: string; type: string; blob: Blob };
export type FilesMap = Record<number, StoredFile[]>;
export const EMPTY: Form = { tw: "", upt: "", no: "", tgl: "", kat: "", t: {}, c: {} };

export const IKU: [string, string, string][] = [
["Penerimaan PNBP Non SDA","Juta Rupiah","Triwulanan"],["Volume produksi perikanan tangkap","Ton","Triwulanan"],
["Persentase permohonan pengusahaan yang dianalisa dan/atau dievaluasi","Persen","Tahunan"],["Tingkat Kinerja Pelabuhan","Nilai","Triwulanan"],
["Tingkat Pelayanan Kesyahbandaran","Persen","Tahunan"],["Persentase Pengendalian Pengembangan Fasilitas","Persen","Tahunan"],
["Nilai Pengendalian Lingkungan","Nilai","Triwulanan"],["Kapal Perikanan izin daerah yang memenuhi ketentuan","Kapal","Triwulanan"],
["Tingkat Pemenuhan Persyaratan Bekerja Awak Kapal Perikanan (Nilai)","Nilai","Semesteran"],
["Nilai Pembangunan Zona integritas menuju Wilayah Bebas dari Korupsi (WBK)","Nilai","Tahunan"],
["Persentase Rekomendasi Hasil Pengawasan yang Dimanfaatkan untuk Perbaikan Kinerja","Persen","Triwulanan"],
["Nilai PM SAKIP","Nilai","Tahunan"],["Indeks Profesionalitas ASN","Indeks","Semesteran"],
["Persentase Rencana Umum Pengadaan PBJ yang Diumumkan pada SIRUP","Persen","Triwulanan"],["Persentase Pengelolaan BMN","Persen","Tahunan"],
["Nilai IKPA","Nilai","Semesteran"],["Nilai Kinerja Perencanaan Anggaran","Nilai","Tahunan"],["Nilai Survei Kepuasan Masyarakat lingkup","Indeks","Triwulanan"]];

export const UPT = `Balai Besar Penangkapan Ikan (BBPI)|BBPI|Semarang|Jawa Tengah
PPS Belawan|PPS|Medan|Sumatera Utara
PPS Bungus|PPS|Padang|Sumatera Barat
PPS Cilacap|PPS|Cilacap|Jawa Tengah
PPS Nizam Zachman Jakarta|PPS|Jakarta Utara|DKI Jakarta
PPS Kendari|PPS|Kendari|Sulawesi Tenggara
PPS Bitung|PPS|Bitung|Sulawesi Utara
PPN Sibolga|PPN|Sibolga|Sumatera Utara
PPN Tanjungpandan|PPN|Belitung|Kepulauan Bangka Belitung
PPN Sungailiat|PPN|Bangka|Kepulauan Bangka Belitung
PPN Palabuhanratu|PPN|Sukabumi|Jawa Barat
PPN Karangantu|PPN|Serang|Banten
PPN Pekalongan|PPN|Pekalongan|Jawa Tengah
PPN Kejawanan|PPN|Cirebon|Jawa Barat
PPN Prigi|PPN|Trenggalek|Jawa Timur
PPN Brondong|PPN|Lamongan|Jawa Timur
PPN Pemangkat|PPN|Sambas|Kalimantan Barat
PPN Pengambengan|PPN|Jembrana|Bali
PPN Kwandang|PPN|Gorontalo Utara|Gorontalo
PPN Ambon|PPN|Ambon|Maluku
PPN Ternate|PPN|Ternate|Maluku Utara
PPN Tual|PPN|Tual|Maluku
PPP Teluk Batang|PPP|Kayong Utara|Kalimantan Barat`.split("\n").map((l) => { const [n, j, k, p] = l.split("|"); return { n, j, k, p }; });

const PFX: Record<string, string> = { PPS: "Pelabuhan Perikanan Samudera ", PPN: "Pelabuhan Perikanan Nusantara ", PPP: "Pelabuhan Perikanan Pantai " };
export const fullName = (u: (typeof UPT)[number]) => (u.j === "BBPI" ? "Balai Besar Penangkapan Ikan" : PFX[u.j] + u.n.replace(/^PP[SNP] /, ""));
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const fmtDate = (v: string) => { if (!v) return ""; const [y, m, d] = v.split("-"); return `${+d} ${BULAN[+m - 1]} ${y}`; };

export function pn(s?: string): number | null {
  s = String(s ?? "").trim(); if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s); return isNaN(n) ? null : n;
}
export const fmt = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
export function pctNum(f: Form, i: number): number | null { const t = pn(f.t[i]), c = pn(f.c[i]); return t && c !== null ? Math.round((c / t) * 100) : null; }
export const pct = (f: Form, i: number) => { const p = pctNum(f, i); return p === null ? "-" : p + "%"; };

/** Mode development: Target & lampiran TIDAK wajib (memudahkan testing). Di production wajib.
 *  Paksa lewat env: NEXT_PUBLIC_SKIP_VALIDATION=true|false */
export const RELAX = process.env.NEXT_PUBLIC_SKIP_VALIDATION
  ? process.env.NEXT_PUBLIC_SKIP_VALIDATION === "true"
  : process.env.NODE_ENV !== "production";

/** Tahun nota: otomatis dari Tanggal Surat; bila belum diisi, tahun berjalan. */
export const yearOf = (f: Form) => (f.tgl ? f.tgl.slice(0, 4) : String(new Date().getFullYear()));
