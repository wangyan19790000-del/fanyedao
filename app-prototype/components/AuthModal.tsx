"use client";
import { useEffect, useRef, useState } from "react";
import { initTcb } from "@/lib/tcb";
import MozaiImage from "./MozaiImage";

type AuthErrLike = { message?: string; msg?: string; helpMessage?: string; category?: string; code?: string };
type ResetUpdate = (a: { nonce: string; password: string }) => Promise<{ error: AuthErrLike | null }>;

// 把 SDK 抛出的各种错误对象（Error / {message, code} / 字符串）统一成一句能看懂的话
export function describeAuthError(e: unknown, fallback: string): string {
  if (!e) return fallback;
  if (typeof e === "string") return e;
  const o = e as AuthErrLike;
  if (o.category === "PROVIDER_NOT_ENABLED" || o.category === "LOGIN_METHOD_DISABLED") {
    return "邮箱登录还没开通：请到云开发控制台「登录授权」里开启邮箱密码登录";
  }
  if (o.category === "RATE_LIMITED") return "操作太频繁了，等一分钟再试";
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
  const [view, setView] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [agreed, setAgreed] = useState(false);
  const resetRef = useRef<ResetUpdate | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const goView = (v: "login" | "forgot") => { setView(v); setErr(""); setSent(false); setCode(""); setNewPassword(""); resetRef.current = null; };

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
        if (cat === "INVALID_CREDENTIALS" || cat === "WRONG_PASSWORD") { setErr("邮箱或密码不对，忘记了可以点下面的“忘记密码”"); return; }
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

  // 忘记密码第一步：给邮箱发验证码（走云开发默认邮件服务，每分钟限 10 封）
  const sendResetCode = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr("请填正确的邮箱"); return; }
    if (busy || cooldown > 0) return;
    setBusy(true); setErr("");
    try {
      const app = await initTcb();
      if (!app) { setErr("云端未配置"); return; }
      const { data, error } = await app.auth({ persistence: "local" }).resetPasswordForEmail(email.trim());
      if (error || !data?.updateUser) { setErr(describeAuthError(error, "验证码发送失败，稍后再试")); return; }
      resetRef.current = data.updateUser as ResetUpdate;
      setSent(true); setCode(""); setCooldown(60);
    } catch (e: unknown) {
      setErr(describeAuthError(e, "出错了，再试一次"));
    } finally {
      setBusy(false);
    }
  };

  // 忘记密码第二步：验证码 + 新密码，成功后 SDK 会自动登录
  const confirmReset = async () => {
    if (!resetRef.current) { setErr("请先获取验证码"); return; }
    if (!/^\d{4,8}$/.test(code.trim())) { setErr("请填邮件里的验证码"); return; }
    if (newPassword.length < 6) { setErr("新密码至少 6 位"); return; }
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const { error } = await resetRef.current({ nonce: code.trim(), password: newPassword });
      if (error) { setErr(describeAuthError(error, "验证码不对或已过期")); return; }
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
        {view === "login" ? <>
          <h3>欢迎来翻页岛</h3>
          <p className="auth-hint">请家长登录。孩子的阅读记录会保存到云端，换手机也不会丢。</p>
          <label className="auth-consent"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>我是孩子的监护人，已阅读并同意<a href="/privacy" target="_blank" rel="noopener noreferrer">《隐私政策》</a></span></label>
          <input type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          {err && <p className="auth-err">{err}</p>}
          <button className="auth-primary" disabled={busy || !agreed} onClick={submit}>{busy ? "稍等…" : "登录 / 注册"}</button>
          <button className="auth-more" onClick={() => goView("forgot")}>忘记密码？</button>
        </> : <>
          <h3>找回密码</h3>
          <p className="auth-hint">我们会给注册邮箱发一封验证码邮件，填入验证码并设置新密码。</p>
          <input type="email" placeholder="注册时用的邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="auth-code-row">
            <input type="text" inputMode="numeric" maxLength={8} placeholder="邮件验证码" value={code} disabled={!sent} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            <button className="auth-send" disabled={busy || cooldown > 0} onClick={sendResetCode}>{cooldown > 0 ? `${cooldown}s 后重发` : sent ? "重新发送" : "获取验证码"}</button>
          </div>
          <input type="password" placeholder="新密码（至少 6 位）" value={newPassword} disabled={!sent} onChange={(e) => setNewPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && confirmReset()} />
          {err && <p className="auth-err">{err}</p>}
          <button className="auth-primary" disabled={busy || !sent} onClick={confirmReset}>{busy ? "稍等…" : "重置密码并登录"}</button>
          <button className="auth-more" onClick={() => goView("login")}>返回登录</button>
        </>}
        <button className="auth-close" onClick={onClose}>先不登录，随便逛逛</button>
      </div>
    </div>
  );
}
