"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setMsg(null);
    if (!isSupabaseConfigured) {
      setMsg("Supabase が未設定です。READMEのセットアップを完了してください。");
      return;
    }
    if (!email || !password) {
      setMsg("メールアドレスとパスワードを入力してください。");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("登録しました。確認メールが届いた場合はリンクをクリックしてください。そのままログインもできます。");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/");
      }
    } catch (e) {
      const err = e as { message?: string };
      setMsg("エラー: " + (err.message ?? "もう一度お試しください"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container" style={{ maxWidth: 420 }}>
      <div className="card mt24">
        <div className="h2">{mode === "login" ? "ログイン" : "新規登録"}</div>
        <p className="faint" style={{ fontSize: 13 }}>
          学習履歴・正答率・復習リストを保存できます。
        </p>

        <label className="label">メールアドレス</label>
        <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label className="label">パスワード(6文字以上)</label>
        <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />

        {msg && <div className="banner info mt16" style={{ whiteSpace: "pre-wrap" }}>{msg}</div>}

        <button className="btn btn-primary mt16" onClick={submit} disabled={busy}>
          {busy ? "処理中…" : mode === "login" ? "ログイン" : "登録する"}
        </button>

        <button
          className="btn btn-ghost mt8"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMsg(null);
          }}
        >
          {mode === "login" ? "アカウントを作る →" : "← ログインに戻る"}
        </button>
      </div>
    </main>
  );
}
