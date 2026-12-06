"use client";
import { createClient } from "@supabase/supabase-js";
// Nilai diisi dari SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY lewat `env` di next.config.mjs.
// Publishable key memang boleh ada di browser; keamanan dijaga RLS.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
