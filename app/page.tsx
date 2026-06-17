"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES, CATEGORY_COLOR } from "@/lib/categories";
import { fetchCategoryCounts } from "@/lib/questions";
import { useAuth } from "@/components/AuthProvider";

export default function Home() {
  const { user, configured } = useAuth();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    if (!configured) return;
    fetchCategoryCounts()
      .then((c) => {
        setCounts(c);
        setTotal(Object.values(c).reduce((a, b) => a + b, 0));
      })
      .catch(() => setTotal(0));
  }, [configured]);

  return (
    <main className="container">
      <div className="h1">G検定道場</div>
      <p className="muted" style={{ marginBottom: 16 }}>
        予想問題でスキマ学習。分野別演習・模試・復習・正答率記録に対応。
      </p>

      {!configured && (
        <div className="banner mt8">
          ⚠️ Supabase が未設定です。<code>.env.local</code> に接続情報を設定すると問題が読み込まれます(セットアップ手順は README 参照)。
        </div>
      )}

      {!user && configured && (
        <div className="banner info mt8">
          ログインなしでも問題は解けますが、<b>ログイン</b>すると正答率・復習・ブックマークが保存されます。
          <Link href="/login" style={{ textDecoration: "underline", marginLeft: 6 }}>
            ログイン/新規登録 →
          </Link>
        </div>
      )}

      {/* おすすめモード */}
      <div className="h2 mt24">演習モード</div>
      <div className="grid grid-2">
        <Link href="/quiz?count=10" className="card" style={{ display: "block" }}>
          <div style={{ fontSize: 22 }}>⚡</div>
          <div style={{ fontWeight: 700, marginTop: 6 }}>クイック10問</div>
          <div className="faint" style={{ fontSize: 13 }}>全分野からランダム10問</div>
        </Link>
        <Link href="/exam" className="card" style={{ display: "block" }}>
          <div style={{ fontSize: 22 }}>📝</div>
          <div style={{ fontWeight: 700, marginTop: 6 }}>模試モード</div>
          <div className="faint" style={{ fontSize: 13 }}>本番形式・制限時間つき</div>
        </Link>
      </div>

      {/* 分野別 */}
      <div className="h2 mt24">分野別に解く</div>
      <div className="grid">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={`/quiz?category=${encodeURIComponent(cat)}&count=15`}
            className="card between"
            style={{ display: "flex" }}
          >
            <span className="row">
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: CATEGORY_COLOR[cat],
                  display: "inline-block",
                }}
              />
              <b>{cat}</b>
            </span>
            <span className="faint" style={{ fontSize: 13 }}>
              {counts[cat] ?? 0} 問 →
            </span>
          </Link>
        ))}
      </div>

      <p className="faint center mt24" style={{ fontSize: 12 }}>
        収録問題数: {total === null ? "読み込み中…" : `${total} 問`}　/　AI生成の予想問題です。誤りは「⚐報告」でお知らせください。
      </p>
    </main>
  );
}
