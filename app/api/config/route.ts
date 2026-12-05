import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Selalu ambil dari database (tanpa cache), supaya perubahan admin langsung terlihat pada muat ulang berikutnya.
// Datanya kecil (satu baris), dan aplikasi tidak menunggu respons ini: ia sudah tampil dari data bawaan/salinan browser.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
    const { data, error } = await sb
      .from("config_versions").select("id,data,created_at")
      .order("id", { ascending: false }).limit(1).single();
    if (error || !data) throw error ?? new Error("kosong");
    return NextResponse.json(
      { version: data.id, updatedAt: data.created_at, config: data.data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Klien otomatis memakai salinan di browser atau data bawaan.
    return NextResponse.json({ error: "config_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}