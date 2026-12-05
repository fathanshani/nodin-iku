import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const revalidate = 60; // cache 60 detik di Vercel

export async function GET() {
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
  const { data, error } = await sb
    .from("config_versions").select("id,data,created_at")
    .order("id", { ascending: false }).limit(1).single();
  if (error || !data) return NextResponse.json({ error: "config_unavailable" }, { status: 503 });
  return NextResponse.json(
    { version: data.id, updatedAt: data.created_at, config: data.data },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
