"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Question } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import {
  recordAttempt,
  toggleBookmark,
  isBookmarked,
  reportQuestion,
} from "@/lib/questions";
import { CATEGORY_COLOR } from "@/lib/categories";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function arraysEqual(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

interface Props {
  questions: Question[];
  title: string;
  /** 模試モード: 即時採点せず最後にまとめて結果表示 */
  examMode?: boolean;
  /** 制限時間(秒)。模試モード用。 */
  timeLimitSec?: number;
}

export default function QuizRunner({ questions, title, examMode = false, timeLimitSec }: Props) {
  const { user } = useAuth();
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [marked, setMarked] = useState(false);
  const [remaining, setRemaining] = useState(timeLimitSec ?? 0);
  // 模試モードの解答を保持(この出題インスタンス内だけ)
  const examAnswers = useRef<Record<number, number[]>>({});

  const q = questions[idx];
  const isMulti = q?.type === "multiple";

  // 模試モードの制限時間カウントダウン
  useEffect(() => {
    if (!examMode || !timeLimitSec || finished) return;
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(t);
          setFinished(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [examMode, timeLimitSec, finished]);

  // 設問が変わったらブックマーク状態を取得
  useEffect(() => {
    setMarked(false);
    if (user && q) isBookmarked(user.id, q.id).then(setMarked);
  }, [user, q]);

  const correctCount = useMemo(() => results.filter(Boolean).length, [results]);

  if (!q) {
    return (
      <div className="container">
        <div className="card center">
          <p className="muted">この条件に合う問題がありません。</p>
          <Link href="/" className="btn mt16">
            ホームへ
          </Link>
        </div>
      </div>
    );
  }

  // ----- 結果画面 -----
  if (finished) {
    const total = examMode ? questions.length : results.length;
    const correct = examMode
      ? questions.filter((qq, i) => arraysEqual(examAnswers.current[i] ?? [], qq.answer)).length
      : correctCount;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    return (
      <div className="container">
        <div className="card center">
          <div className="h2">{title} — 結果</div>
          <div className="big-num mt16" style={{ color: pct >= 70 ? "var(--green)" : "var(--amber)" }}>
            {pct}%
          </div>
          <p className="muted mt8">
            {total}問中 {correct}問 正解
          </p>
          <p className="faint mt8" style={{ fontSize: 13 }}>
            {pct >= 70 ? "合格ライン(目安70%)到達!" : "あと少し。復習で苦手を潰しましょう。"}
          </p>
          <div className="grid grid-2 mt24">
            <button className="btn" onClick={() => location.reload()}>
              もう一度
            </button>
            <Link href="/" className="btn btn-primary">
              ホームへ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const toggleChoice = (i: number) => {
    if (revealed) return;
    if (isMulti) {
      setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
    } else {
      setSelected([i]);
    }
  };

  // 通常モード: 「解答する」で即時採点
  const submit = () => {
    if (selected.length === 0) return;
    const correct = arraysEqual(selected, q.answer);
    setRevealed(true);
    setResults((r) => [...r, correct]);
    if (user) recordAttempt(user.id, q.id, selected, correct);
  };

  const next = () => {
    if (idx + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIdx(idx + 1);
    setSelected([]);
    setRevealed(false);
  };

  // 模試モード: 解答を貯めて最後に採点
  const examNext = () => {
    examAnswers.current[idx] = selected;
    if (user) recordAttempt(user.id, q.id, selected, arraysEqual(selected, q.answer));
    if (idx + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIdx(idx + 1);
    setSelected(examAnswers.current[idx + 1] ?? []);
  };

  const choiceClass = (i: number) => {
    if (!revealed) return "choice" + (selected.includes(i) ? " selected" : "");
    const isAns = q.answer.includes(i);
    const picked = selected.includes(i);
    if (isAns) return "choice correct";
    if (picked && !isAns) return "choice wrong";
    return "choice";
  };

  const onReport = async () => {
    const reason = prompt("この問題の問題点を入力してください(誤答・誤字など)");
    if (reason == null) return;
    await reportQuestion(q.id, user?.id ?? null, reason);
    alert("報告を送信しました。ありがとうございます。");
  };

  const onBookmark = async () => {
    if (!user) {
      alert("ブックマークはログインすると使えます。");
      return;
    }
    const nv = !marked;
    setMarked(nv);
    await toggleBookmark(user.id, q.id, nv);
  };

  return (
    <div className="container">
      {/* ヘッダー */}
      <div className="between" style={{ marginBottom: 10 }}>
        <span className="badge" style={{ color: CATEGORY_COLOR[q.category], borderColor: CATEGORY_COLOR[q.category] }}>
          {q.category}
        </span>
        <span className="muted" style={{ fontSize: 13 }}>
          {idx + 1} / {questions.length}
          {examMode && timeLimitSec ? `　⏱ ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}` : ""}
        </span>
      </div>
      <div className="progress" style={{ marginBottom: 16 }}>
        <i style={{ width: `${((idx + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <div className="card">
        <div className="qtext">{q.question}</div>
        {isMulti && <p className="faint" style={{ fontSize: 13, marginTop: -8, marginBottom: 12 }}>※複数選択(あてはまるものをすべて選ぶ)</p>}

        <div className="grid">
          {q.choices.map((c, i) => (
            <button key={i} className={choiceClass(i)} onClick={() => toggleChoice(i)} disabled={revealed && !examMode}>
              <span className="marker">{q.type === "truefalse" ? (i === 0 ? "○" : "×") : LETTERS[i]}</span>
              <span>{c}</span>
            </button>
          ))}
        </div>

        {/* 解説(通常モードで採点後に表示) */}
        {revealed && !examMode && (
          <div className="explain">
            <div className="label">{arraysEqual(selected, q.answer) ? "✅ 正解" : "❌ 不正解"}　解説</div>
            {q.explanation}
          </div>
        )}

        {/* アクション */}
        <div className="between mt16">
          <div className="row">
            <button className="chip" onClick={onBookmark}>
              {marked ? "★ 保存済" : "☆ 保存"}
            </button>
            <button className="chip" onClick={onReport}>
              ⚐ 報告
            </button>
          </div>
          {examMode ? (
            <button className="btn btn-primary" style={{ width: "auto" }} onClick={examNext} disabled={selected.length === 0}>
              {idx + 1 >= questions.length ? "採点する" : "次へ"}
            </button>
          ) : !revealed ? (
            <button className="btn btn-primary" style={{ width: "auto" }} onClick={submit} disabled={selected.length === 0}>
              解答する
            </button>
          ) : (
            <button className="btn btn-primary" style={{ width: "auto" }} onClick={next}>
              {idx + 1 >= questions.length ? "結果を見る" : "次の問題"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
