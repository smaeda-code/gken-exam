import { createClient, SupabaseClient } from "@supabase/supabase-js";

// 公開しても安全な anon キーのみをフロントで使う。
// service_role キーは絶対にここに書かない(サーバー専用・seedスクリプトのみ)。
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// 環境変数が未設定でもビルドが落ちないようにする(設定前の画面で案内を出す)。
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient = createClient(
  url ?? "https://placeholder.supabase.co",
  anonKey ?? "placeholder-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);
