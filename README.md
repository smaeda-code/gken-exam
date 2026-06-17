# G検定道場 — 予想問題集アプリ

G検定の予想問題でスキマ学習できるWebアプリです。**分野別演習・模試モード・間違えた問題の復習・分野別正答率の記録**に対応しています。

研修課題「自作アプリをGitHub + Supabase + Vercelで公開する」の **上級レベル**(Supabase Auth + Row Level Security によるユーザーごとのデータ管理)を満たす構成です。

## 技術スタック

| 役割 | 使うもの |
|---|---|
| フレームワーク | Next.js (App Router) + TypeScript |
| データベース・認証 | Supabase(Postgres / Auth / RLS) |
| コード管理 | GitHub |
| 公開 | Vercel |

## 主な機能

- **演習モード**: クイック10問 / 分野別(7分野)
- **模試モード**: 本番形式・制限時間つき(20〜100問)。最後にまとめて採点
- **採点と解説**: 4択・複数選択・正誤に対応、解説つき
- **復習**: 間違えた問題だけ / ブックマークした問題だけを再演習
- **学習統計**: 全体・分野別の正答率を記録(要ログイン)
- **誤り報告**: AI生成問題の誤りをユーザーが報告できる

---

## セットアップ手順

### 0. 前提

- Node.js 18以上、Git、GitHub / Supabase / Vercel の各アカウント

### 1. Supabase プロジェクトを作る

1. https://supabase.com にログインし「New project」でプロジェクト作成
2. 左メニュー **SQL Editor** を開き、[`supabase/schema.sql`](supabase/schema.sql) の中身を貼り付けて **Run**(テーブルとRLSが作成される)
3. 左メニュー **Project Settings → API** で以下をメモ:
   - `Project URL`
   - `anon public` キー
   - `service_role` キー(秘密)

### 2. ローカルで動かす

```bash
npm install
cp .env.local.example .env.local   # 値を埋める
```

`.env.local` に手順1の値を設定:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=（anon public キー）
SUPABASE_SERVICE_ROLE_KEY=（service_role キー）
```

### 3. 問題データを投入する

```bash
node scripts/seed.mjs
```

`data/questions/*.json` の問題が Supabase に投入されます。

```bash
npm run dev    # http://localhost:3000 で確認
```

### 4. GitHub に push する

```bash
git init
git add .
git commit -m "first commit: G検定道場"
gh repo create gken-exam --public --source=. --push
```

> `.env.local` は `.gitignore` 済みなのでキーは公開されません(研修のセキュリティ要件)。

### 5. Vercel にデプロイする

```bash
vercel            # 初回はプロジェクト連携の質問にEnterで進む
vercel --prod     # 本番デプロイ
```

デプロイ後、Vercel ダッシュボード(または `vercel env add`)で**環境変数**を登録:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> `SUPABASE_SERVICE_ROLE_KEY` は **Vercelに登録しない**(フロントから使わないため)。seed はローカルからのみ実行する。

環境変数を追加したら再デプロイ(`vercel --prod`)して反映。発行されたURLを共有すれば課題達成です。

---

## セキュリティ設計(研修要件)

- APIキーは `.env.local` に置き `.gitignore` で除外。コミットしない
- フロントでは公開しても安全な **anon キー**のみ使用。**service_role キー**は seed スクリプト(ローカル)専用
- Supabase の **Row Level Security** で、`attempts`(解答履歴)・`bookmarks` は本人の行だけ読み書き可能
- 本番の秘密情報は Vercel の環境変数で管理

## 問題データについて

- `data/questions/*.json` に分野別で格納
- AI生成の予想問題のため、内容には誤りが含まれる可能性があります。アプリ内の「⚐報告」から指摘できます
- 問題を追加するには JSON を足して `node scripts/seed.mjs` を再実行
