"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import QuizRunner from "@/components/QuizRunner";
import { fetchQuestions } from "@/lib/questions";
import type { Question } from "@/lib/types";

function QuizInner() {
  const params = useSearchParams();
  const category = params.get("category") ?? undefined;
  const count = Number(params.get("count") ?? "15");

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchQuestions({ category, limit: count, random: true })
      .then(setQuestions)
      .catch((e) => setError(e.message ?? "読み込みに失敗しました"));
  }, [category, count]);

  if (error)
    return (
      <div className="container">
        <div className="banner mt24">問題の読み込みに失敗しました: {error}</div>
      </div>
    );
  if (!questions)
    return (
      <div className="container">
        <p className="muted center mt24">問題を読み込み中…</p>
      </div>
    );

  return <QuizRunner questions={questions} title={category ?? "ランダム演習"} />;
}

export default function QuizPage() {
  return (
    <Suspense fallback={<p className="muted center mt24">読み込み中…</p>}>
      <QuizInner />
    </Suspense>
  );
}
