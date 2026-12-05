import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { validateConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Client yang bertindak sebagai pengguna (token dari header). RLS tetap berlaku di database. */
function asUser(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return null;
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
}

/** Simpan = tambah versi baru (juga dipakai untuk "Pulihkan": kirim data versi lama). */
export async function POST(req: Request) {
  const sb = asUser(req);
  if (!sb) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const errors = validateConfig(body?.data);
  if (errors.length) return NextResponse.json({ error: "validation", errors }, { status: 422 });

  const { data, error } = await sb.from("config_versions")
    .insert({ data: body.data, note: String(body.note ?? "").slice(0, 300) || null, created_by: u.user.id })
    .select("id").single();
  if (error) return NextResponse.json({ error: "forbidden_or_failed", detail: error.message }, { status: 403 }); // bukan admin => ditolak RLS
  return NextResponse.json({ version: data.id });
}

/** Daftar riwayat (admin saja; pembacaan sendiri sebenarnya publik). */
export async function GET(req: Request) {
  const sb = asUser(req);
  if (!sb) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data, error } = await sb.from("config_versions")
    .select("id,note,created_by,created_at").order("id", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ versions: data });
}
