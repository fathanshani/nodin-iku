import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, readFile, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const run = promisify(execFile);

// Lokasi umum LibreOffice; SOFFICE_PATH (env) diprioritaskan, lalu PATH, lalu lokasi default OS.
const CANDIDATES = [
  process.env.SOFFICE_PATH,
  "soffice",
  "libreoffice",
  "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
  "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
  "/Applications/LibreOffice.app/Contents/MacOS/soffice",
  "/usr/bin/soffice",
  "/opt/libreoffice/program/soffice",
].filter(Boolean) as string[];

async function findSoffice(): Promise<string | null> {
  for (const c of CANDIDATES) {
    try {
      if (path.isAbsolute(c)) await access(c);
      await run(c, ["--version"], { timeout: 30_000 });
      return c;
    } catch {}
  }
  return null;
}

const fail = (error: string, detail: string) => {
  console.error(`[convert] ${error}: ${detail}`);
  return NextResponse.json({ error, detail }, { status: 501 });
};

// Cek status: buka http://localhost:3000/api/convert di browser.
export async function GET() {
  const bin = await findSoffice();
  return NextResponse.json(bin ? { ok: true, soffice: bin } : { ok: false, tried: CANDIDATES });
}

// Stateless: DOCX diterima, dikonversi, PDF dikembalikan, file sementara langsung dihapus.
export async function POST(req: NextRequest) {
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > 5_000_000) return NextResponse.json({ error: "invalid_size" }, { status: 400 });
  const bin = await findSoffice();
  if (!bin) return fail("soffice_not_found", "LibreOffice tidak ditemukan. Pasang LibreOffice atau isi SOFFICE_PATH di .env.local lalu restart.");
  const dir = await mkdtemp(path.join(tmpdir(), "nodin-"));
  try {
    await writeFile(path.join(dir, "nota.docx"), buf);
    await run(bin, ["--headless", "--norestore", `-env:UserInstallation=${pathToFileURL(path.join(dir, "profile")).href}`, "--convert-to", "pdf", "--outdir", dir, path.join(dir, "nota.docx")], { timeout: 55_000 });
    const pdf = await readFile(path.join(dir, "nota.pdf"));
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } catch (e) {
    return fail("convert_failed", e instanceof Error ? e.message : String(e));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
