// 問題データ(data/questions/*.json)を Supabase に投入するスクリプト。
//   使い方:  node scripts/seed.mjs
// 必要な環境変数(.env.local に記載):
//   NEXT_PUBLIC_SUPABASE_URL        ... プロジェクトURL
//   SUPABASE_SERVICE_ROLE_KEY       ... service_role キー(秘密。絶対にコミットしない)
//
// このスクリプトはローカル実行専用。service_role キーはフロントには出さない。

import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

// .env.local を簡易パース
function loadEnv() {
  const p = join(root, ".env.local");
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を .env.local に設定してください。");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

const dir = join(root, "data", "questions");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
let all = [];
for (const f of files) {
  const rows = JSON.parse(readFileSync(join(dir, f), "utf8"));
  all = all.concat(rows);
  console.log(`  読込: ${f} (${rows.length}問)`);
}
console.log(`合計 ${all.length} 問を投入します…`);

// 簡易バリデーション
const valid = all.filter((q) => {
  const ok =
    q.category &&
    q.question &&
    Array.isArray(q.choices) &&
    q.choices.length >= 2 &&
    Array.isArray(q.answer) &&
    q.answer.every((i) => i >= 0 && i < q.choices.length);
  if (!ok) console.warn("  ⚠️ 不正な問題をスキップ:", q.question?.slice(0, 30));
  return ok;
});

// 500件ずつ投入
const chunkSize = 500;
let inserted = 0;
for (let i = 0; i < valid.length; i += chunkSize) {
  const chunk = valid.slice(i, i + chunkSize);
  const { error } = await supabase.from("questions").insert(chunk);
  if (error) {
    console.error("❌ 投入エラー:", error.message);
    process.exit(1);
  }
  inserted += chunk.length;
  console.log(`  ✅ ${inserted}/${valid.length}`);
}
console.log("🎉 完了しました。");
