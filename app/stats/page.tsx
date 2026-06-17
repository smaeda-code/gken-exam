"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { fetchCategoryStats } from "@/lib/questions";
import { CATEGORIES, CATEGORY_COLOR } from "@/lib/categories";
import type { CategoryStat } from "@/lib/types";

export default function StatsPage() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<CategoryStat[] | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchCategoryStats(user.id).then(setStats).catch(() => setStats([]));
  }, [user]);

  if (loading) return <p className="muted center mt24">読み込み中…</p>;

  if (!user)
    return (
      <main className="container">
        <div className="banner info mt24">
          学習統計はログインすると記録されます。
          <Link href="/login" style={{ textDecoration: "underline", marginLeft: 6 }}>
            ログイン →
          </Link>
        </div>
      </main>
    );

  const byCat = new Map((stats ?? []).map((s) => [s.category, s]));
  const totalAns = (stats ?? []).reduce((a, s) => a + s.total, 0);
  const totalCorrect = (stats ?? []).reduce((a, s) => a + s.correct, 0);
  const overall = totalAns ? Math.round((totalCorrect / totalAns) * 100) : 0;

  return (
    <main className="container">
      <div className="h1">学習統計</div>

      <div className="card center mt16">
        <div className="faint" style={{ fontSize: 13 }}>全体の正答率</div>
        <div className="big-num mt8" style={{ color: overall >= 70 ? "var(--green)" : "var(--amber)" }}>
          {overall}%
        </div>
        <div className="muted mt8" style={{ fontSize: 13 }}>
          累計 {totalAns} 問解答 / {totalCorrect} 問正解
        </div>
      </div>

      <div className="h2 mt24">分野別の正答率</div>
      <div className="grid">
        {CATEGORIES.map((cat) => {
          const s = byCat.get(cat);
          const acc = s ? s.accuracy : 0;
          return (
            <div key={cat} className="card">
              <div className="between" style={{ marginBottom: 8 }}>
                <span className="row">
                  <span style={{ width: 10, height: 10, borderRadius: 999, background: CATEGORY_COLOR[cat] }} />
                  <b>{cat}</b>
                </span>
                <span className="muted" style={{ fontSize: 13 }}>
                  {s ? `${s.correct}/${s.total}（${acc}%）` : "未挑戦"}
                </span>
              </div>
              <div className="progress">
                <i style={{ width: `${acc}%`, background: CATEGORY_COLOR[cat] }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-2 mt24">
        <Link href="/review" className="btn">
          苦手を復習する
        </Link>
        <Link href="/" className="btn btn-primary">
          演習に戻る
        </Link>
      </div>
    </main>
  );
}
