import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./supabase/env";

let client: SupabaseClient | null = null;

/** 公開データを読むためのクライアント（anon キー。RLS で公開中のデータだけが見える） */
export function getSupabase(): SupabaseClient {
  if (client) return client;
  const { url, key } = supabaseEnv();
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
