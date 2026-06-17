"use client";

import { useState } from "react";
import QuizRunner from "@/components/QuizRunner";
import { fetchQuestions } from "@/lib/questions";
import type { Question } from "@/lib/types";

// 模試プリセット(本番のG検定は約190〜220問/120分。ここは時間に合わせて選べるようにする)
const PRESETS = [
  { label: "ミニ模試", count: 20, min: 15 },
  { label: "ハーフ模試", count: 50, min: 35 },
  { label: "フル模試", count: 100, min: 70 },
];

export default function ExamPage() {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [limitSec, setLimitSec] = useState(0);
  const [loading, setLoading] = useState(false);

  const start = async (count: number, min: number) => {
    setLoading(true);
    try {
      const qs = await fetchQuestions({ limit: count, random: true });
      setLimitSec(min * 60);
      setQuestions(qs);
    } finally {
      setLoading(false);
    }
  };

  if (questions) {
    return <QuizRunner questions={questions} title="模試" examMode timeLimitSec={limitSec} />;
  }

  return (
    <main className="container">
      <div className="h1">模試モード</div>
      <p className="muted" style={{ marginBottom: 16 }}>
        本番形式。途中で答えは表示されず、最後にまとめて採点します。制限時間つき。
      </p>
      <div className="grid">
        {PRESETS.map((p) => (
          <button key={p.label} className="card between" style={{ cursor: "pointer" }} onClick={() => start(p.count, p.min)} disabled={loading}>
            <span>
              <b>{p.label}</b>
              <span className="faint" style={{ fontSize: 13, marginLeft: 10 }}>
                {p.count}問 / {p.min}分
              </span>
            </span>
            <span className="faint">→</span>
          </button>
        ))}
      </div>
      {loading && <p className="muted center mt16">問題を準備中…</p>}
    </main>
  );
}
