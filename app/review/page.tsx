"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QuizRunner from "@/components/QuizRunner";
import { useAuth } from "@/components/AuthProvider";
import { fetchWrongQuestions, fetchBookmarkedQuestions } from "@/lib/questions";
import type { Question } from "@/lib/types";

export default function ReviewPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<"wrong" | "bookmark">("wrong");
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!user) return;
    setQuestions(null);
    const fn = tab === "wrong" ? fetchWrongQuestions : fetchBookmarkedQuestions;
    fn(user.id).then(setQuestions).catch(() => setQuestions([]));
  }, [user, tab]);

  if (loading) return <p className="muted center mt24">読み込み中…</p>;

  if (!user)
    return (
      <main className="container">
        <div className="banner info mt24">
          復習機能はログインすると使えます。
          <Link href="/login" style={{ textDecoration: "underline", marginLeft: 6 }}>
            ログイン →
          </Link>
        </div>
      </main>
    );

  if (running && questions && questions.length > 0) {
    return <QuizRunner questions={questions} title={tab === "wrong" ? "間違えた問題の復習" : "ブックマーク復習"} />;
  }

  return (
    <main className="container">
      <div className="h1">復習</div>
      <div className="row mt16" style={{ marginBottom: 16 }}>
        <button className={`chip ${tab === "wrong" ? "active" : ""}`} onClick={() => setTab("wrong")}>
          間違えた問題
        </button>
        <button className={`chip ${tab === "bookmark" ? "active" : ""}`} onClick={() => setTab("bookmark")}>
          ★ ブックマーク
        </button>
      </div>

      {questions === null ? (
        <p className="muted center mt24">読み込み中…</p>
      ) : questions.length === 0 ? (
        <div className="card center">
          <p className="muted">
            {tab === "wrong" ? "間違えた問題はまだありません。" : "ブックマークした問題はまだありません。"}
          </p>
          <Link href="/" className="btn mt16">
            問題を解きに行く
          </Link>
        </div>
      ) : (
        <div className="card center">
          <div className="big-num">{questions.length}</div>
          <p className="muted mt8">問の{tab === "wrong" ? "苦手問題" : "ブックマーク"}があります</p>
          <button className="btn btn-primary mt16" onClick={() => setRunning(true)}>
            復習を始める
          </button>
        </div>
      )}
    </main>
  );
}
