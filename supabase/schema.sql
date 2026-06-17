-- ============================================================
--  G検定 予想問題集アプリ  Supabase スキーマ
--  Supabase ダッシュボード → SQL Editor に貼り付けて実行してください。
-- ============================================================

-- 拡張(UUID生成)
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. 問題テーブル (questions)
--    全ユーザーが閲覧可能(anon でも読める)。書き込みは管理者(service_role)のみ。
-- ------------------------------------------------------------
create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,                       -- 分野
  subcategory text,                                -- 小分類(任意)
  type        text not null default 'single'       -- single | multiple | truefalse
              check (type in ('single','multiple','truefalse')),
  question    text not null,                        -- 問題文
  choices     jsonb not null,                       -- 選択肢の配列 ["...","..."]
  answer      jsonb not null,                       -- 正解インデックスの配列 [0] や [1,3]
  explanation text not null default '',             -- 解説
  difficulty  int  not null default 2               -- 難易度 1〜3
              check (difficulty between 1 and 3),
  created_at  timestamptz not null default now()
);

create index if not exists questions_category_idx   on public.questions (category);
create index if not exists questions_difficulty_idx  on public.questions (difficulty);

-- ------------------------------------------------------------
-- 2. 解答履歴テーブル (attempts)   ※ログインユーザーごと・RLSで保護
-- ------------------------------------------------------------
create table if not exists public.attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected    jsonb not null,                       -- ユーザーが選んだインデックス配列
  is_correct  boolean not null,
  answered_at timestamptz not null default now()
);

create index if not exists attempts_user_idx     on public.attempts (user_id);
create index if not exists attempts_question_idx on public.attempts (question_id);
create index if not exists attempts_user_time_idx on public.attempts (user_id, answered_at desc);

-- ------------------------------------------------------------
-- 3. ブックマーク (bookmarks)      ※ログインユーザーごと・RLSで保護
-- ------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id     uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- ------------------------------------------------------------
-- 4. 問題の誤り報告 (reports)       ※誰でも投稿可・閲覧は管理者のみ
-- ------------------------------------------------------------
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  reason      text not null default '',
  created_at  timestamptz not null default now()
);

-- ============================================================
--  Row Level Security (RLS)  — 研修のセキュリティ要件
-- ============================================================

-- questions: 全員が読める。書き込みポリシーは作らない(= service_role のみ可能)
alter table public.questions enable row level security;
drop policy if exists "questions are readable by everyone" on public.questions;
create policy "questions are readable by everyone"
  on public.questions for select
  using (true);

-- attempts: 自分の行だけ読み書きできる
alter table public.attempts enable row level security;
drop policy if exists "own attempts select" on public.attempts;
create policy "own attempts select" on public.attempts
  for select using (auth.uid() = user_id);
drop policy if exists "own attempts insert" on public.attempts;
create policy "own attempts insert" on public.attempts
  for insert with check (auth.uid() = user_id);
drop policy if exists "own attempts delete" on public.attempts;
create policy "own attempts delete" on public.attempts
  for delete using (auth.uid() = user_id);

-- bookmarks: 自分の行だけ読み書きできる
alter table public.bookmarks enable row level security;
drop policy if exists "own bookmarks all" on public.bookmarks;
create policy "own bookmarks all" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reports: ログインユーザーは投稿できる。閲覧は管理者(service_role)のみ。
alter table public.reports enable row level security;
drop policy if exists "anyone can insert report" on public.reports;
create policy "anyone can insert report" on public.reports
  for insert with check (true);

-- ============================================================
--  集計用ビュー: 分野別の正答率(ログインユーザー単位)
-- ============================================================
create or replace view public.category_stats
with (security_invoker = true) as
select
  a.user_id,
  q.category,
  count(*)                                    as total,
  count(*) filter (where a.is_correct)        as correct,
  round(100.0 * count(*) filter (where a.is_correct) / nullif(count(*),0), 1) as accuracy
from public.attempts a
join public.questions q on q.id = a.question_id
group by a.user_id, q.category;
