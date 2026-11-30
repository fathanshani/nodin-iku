import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const run = promisify(execFile);

// Stateless: DOCX diterima, dikonversi LibreOffice, PDF dikembalikan, file sementara langsung dihapus.
export async function POST(req: NextRequest) {
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > 5_000_000) return NextResponse.json({ error: "invalid_size" }, { status: 400 });
  const dir = await mkdtemp(path.join(tmpdir(), "nodin-"));
  try {
    await writeFile(path.join(dir, "nota.docx"), buf);
    await run(process.env.SOFFICE_PATH || "soffice",
      ["--headless", "--norestore", `-env:UserInstallation=${pathToFileURL(path.join(dir, "profile")).href}`, "--convert-to", "pdf", "--outdir", dir, path.join(dir, "nota.docx")],
      { timeout: 55_000 });
    const pdf = await readFile(path.join(dir, "nota.pdf"));
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[convert] gagal. Pastikan LibreOffice terpasang (atau set SOFFICE_PATH):", e);
    return NextResponse.json({ error: "convert_unavailable" }, { status: 501 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
