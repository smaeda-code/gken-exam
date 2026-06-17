"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { supabase } from "@/lib/supabaseClient";

export default function NavBar() {
  const { user } = useAuth();
  return (
    <nav className="nav">
      <Link href="/" className="brand">
        G検定<span>道場</span>
      </Link>
      <div className="spacer" />
      <Link href="/stats" className="navlink">
        統計
      </Link>
      <Link href="/review" className="navlink">
        復習
      </Link>
      {user ? (
        <button
          className="navlink"
          style={{ background: "none", border: "none", cursor: "pointer" }}
          onClick={() => supabase.auth.signOut()}
        >
          ログアウト
        </button>
      ) : (
        <Link href="/login" className="navlink">
          ログイン
        </Link>
      )}
    </nav>
  );
}
