"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import MozaiImage from "./MozaiImage";

export default function AuthModal({
  onClose,
  onSignedIn,
}: {
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!supabase) { setErr("云端未配置"); return; }
    if (!email.trim() || password.length < 6) { setErr("请填邮箱，密码至少 6 位"); return; }
    setBusy(true); setErr("");
    const fn = mode === "signup"
      ? supabase.auth.signUp({ email: email.trim(), password })
      : supabase.auth.signInWithPassword({ email: email.trim(), password });
    const { error } = await fn;
    setBusy(false);
    if (error) { setErr(error.message || "出错了，再试一次"); return; }
    onSignedIn();
  };

  return (
    <div className="auth-mask" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <MozaiImage mood="happy" size={64} />
        <h3>{mode === "signup" ? "注册，把小岛留住" : "欢迎回来"}</h3>
        <p className="auth-hint">登录后，你的阅读记录会同步到云端，换手机也不会丢。</p>
        <input type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        {err && <p className="auth-err">{err}</p>}
        <button className="auth-primary" disabled={busy} onClick={submit}>
          {busy ? "稍等…" : mode === "signup" ? "注册并登录" : "登录"}
        </button>
        <button className="auth-switch" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setErr(""); }}>
          {mode === "signup" ? "已有账号？去登录" : "还没有账号？去注册"}
        </button>
        <button className="auth-close" onClick={onClose}>先不登录，随便逛逛</button>
      </div>
    </div>
  );
}
