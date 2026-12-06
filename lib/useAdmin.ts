"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "./supabase";

export type AdminState =
  | { status: "loading" }
  | { status: "out" }                      // belum login
  | { status: "denied"; email: string }    // login, tetapi bukan admin
  | { status: "admin"; email: string };    // boleh mengedit

/** Token terbaru untuk memanggil API admin (otomatis diperbarui Supabase bila hampir kedaluwarsa). */
export async function getToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

// Sengaja TIDAK memakai onAuthStateChange: memanggil supabase di dalam callback-nya
// bisa deadlock dan membuat halaman macet di "Memuat...".
export function useAdmin() {
  const [state, setState] = useState<AdminState>({ status: "loading" });

  const refresh = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const sess = data.session;
      if (!sess) return setState({ status: "out" });
      const { data: ok, error } = await supabase.rpc("is_admin");
      if (error) return setState({ status: "out" });
      const email = sess.user.email ?? "";
      setState(ok ? { status: "admin", email } : { status: "denied", email });
    } catch {
      setState({ status: "out" });
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setState({ status: "out" });
  };
  return { state, signOut };
}