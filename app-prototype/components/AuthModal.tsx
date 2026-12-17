"use client";
import { useState } from "react";
import { initTcb } from "@/lib/tcb";
import MozaiImage from "./MozaiImage";

type AuthErrLike = { message?: string; msg?: string; helpMessage?: string; category?: string; code?: string };

// 把 SDK 抛出的各种错误对象（Error / {message, code} / 字符串）统一成一句能看懂的话
function describeAuthError(e: unknown, fallback: string): string {
  if (!e) return fallback;
  if (typeof e === "string") return e;
  const o = e as AuthErrLike;
  if (o.category === "PROVIDER_NOT_ENABLED" || o.category === "LOGIN_METHOD_DISABLED") {
    return "邮箱登录还没开通：请到云开发控制台「登录授权」里开启邮箱密码登录";
  }
  const msg = o.message || o.msg || o.helpMessage || "";
  if (msg && msg !== "[object Object]") return msg;
  try {
    const s = JSON.stringify(e);
    if (s && s !== "{}") return s;
  } catch {}
  return fallback;
}

export default function AuthModal({
  onClose,
  onSignedIn,
}: {
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [agreed, setAgreed] = useState(false);

  const submit = async () => {
    if (!email.trim() || password.length < 6) { setErr("请填邮箱，密码至少 6 位"); return; }
    if (!agreed) { setErr("请先勾选同意《隐私政策》"); return; }
    setBusy(true); setErr("");
    try {
      const app = await initTcb();
      if (!app) { setErr("云端未配置"); return; }
      const auth = app.auth({ persistence: "local" });
      // v3 接口：失败返回 { error }，不抛异常；旧 signInWithEmailAndPassword 失败会直接抛错
      const signIn = await auth.signInWithPassword({ email: email.trim(), password });
      if (!signIn?.error) { onSignedIn(); return; }
      const cat = signIn.error?.category || "";
      if (cat === "PROVIDER_NOT_ENABLED" || cat === "LOGIN_METHOD_DISABLED") {
        setErr(describeAuthError(signIn.error, "邮箱登录还没开通"));
        return;
      }
      // 登录失败：可能是新用户，尝试注册；已有账号则会注册失败，提示密码不对
      const signUp = await auth.signUp({ email: email.trim(), password });
      if (signUp?.error) {
        if (cat === "INVALID_CREDENTIALS" || cat === "WRONG_PASSWORD") { setErr("邮箱或密码不对"); return; }
        setErr(describeAuthError(signUp.error, "注册失败，邮箱可能已被使用"));
        return;
      }
      onSignedIn();
    } catch (e: unknown) {
      setErr(describeAuthError(e, "出错了，再试一次"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-mask" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <MozaiImage mood="happy" size={64} />
        <h3>欢迎来翻页岛</h3>
        <p className="auth-hint">请家长登录。孩子的阅读记录会保存到云端，换手机也不会丢。</p>
        <label className="auth-consent"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>我是孩子的监护人，已阅读并同意<a href="/privacy" target="_blank" rel="noopener noreferrer">《隐私政策》</a></span></label>
        <input type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        {err && <p className="auth-err">{err}</p>}
        <button className="auth-primary" disabled={busy || !agreed} onClick={submit}>{busy ? "稍等…" : "登录 / 注册"}</button>
        <button className="auth-close" onClick={onClose}>先不登录，随便逛逛</button>
      </div>
    </div>
  );
}
