import { supabase } from "./supabaseClient";
import type { Question, CategoryStat } from "./types";

// Fisher–Yates シャッフル
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 問題を取得(分野指定・件数・ランダム)
export async function fetchQuestions(opts: {
  category?: string;
  limit?: number;
  random?: boolean;
}): Promise<Question[]> {
  let query = supabase.from("questions").select("*");
  if (opts.category) query = query.eq("category", opts.category);
  // 多めに取得してクライアント側でシャッフル(Postgresのrandom()はインデックスが効かないため)
  const fetchLimit = opts.random ? Math.max((opts.limit ?? 20) * 4, 200) : opts.limit ?? 20;
  query = query.limit(fetchLimit);
  const { data, error } = await query;
  if (error) throw error;
  let rows = (data ?? []) as Question[];
  if (opts.random) rows = shuffle(rows);
  if (opts.limit) rows = rows.slice(0, opts.limit);
  return rows;
}

// 解答履歴を記録(ログイン時のみ)
export async function recordAttempt(
  userId: string,
  questionId: string,
  selected: number[],
  isCorrect: boolean
) {
  const { error } = await supabase.from("attempts").insert({
    user_id: userId,
    question_id: questionId,
    selected,
    is_correct: isCorrect,
  });
  if (error) console.error("recordAttempt error", error.message);
}

// 間違えたことのある問題を取得(直近に不正解だったもの)
export async function fetchWrongQuestions(userId: string, limit = 30): Promise<Question[]> {
  const { data: wrong, error } = await supabase
    .from("attempts")
    .select("question_id, is_correct, answered_at")
    .eq("user_id", userId)
    .eq("is_correct", false)
    .order("answered_at", { ascending: false })
    .limit(300);
  if (error) throw error;
  const ids = Array.from(new Set((wrong ?? []).map((r) => r.question_id))).slice(0, limit);
  if (ids.length === 0) return [];
  const { data: qs, error: e2 } = await supabase.from("questions").select("*").in("id", ids);
  if (e2) throw e2;
  return shuffle((qs ?? []) as Question[]);
}

// ブックマーク一覧
export async function fetchBookmarkedQuestions(userId: string): Promise<Question[]> {
  const { data: bm, error } = await supabase
    .from("bookmarks")
    .select("question_id")
    .eq("user_id", userId);
  if (error) throw error;
  const ids = (bm ?? []).map((r) => r.question_id);
  if (ids.length === 0) return [];
  const { data: qs, error: e2 } = await supabase.from("questions").select("*").in("id", ids);
  if (e2) throw e2;
  return (qs ?? []) as Question[];
}

export async function isBookmarked(userId: string, questionId: string): Promise<boolean> {
  const { data } = await supabase
    .from("bookmarks")
    .select("question_id")
    .eq("user_id", userId)
    .eq("question_id", questionId)
    .maybeSingle();
  return Boolean(data);
}

export async function toggleBookmark(userId: string, questionId: string, on: boolean) {
  if (on) {
    await supabase.from("bookmarks").upsert({ user_id: userId, question_id: questionId });
  } else {
    await supabase.from("bookmarks").delete().eq("user_id", userId).eq("question_id", questionId);
  }
}

// 分野別正答率
export async function fetchCategoryStats(userId: string): Promise<CategoryStat[]> {
  const { data, error } = await supabase
    .from("category_stats")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []) as CategoryStat[];
}

// 問題の誤り報告
export async function reportQuestion(questionId: string, userId: string | null, reason: string) {
  await supabase.from("reports").insert({ question_id: questionId, user_id: userId, reason });
}

// 各分野の問題数を取得
export async function fetchCategoryCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.from("questions").select("category");
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of data ?? []) counts[row.category] = (counts[row.category] ?? 0) + 1;
  return counts;
}
