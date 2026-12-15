"use client";
import { useEffect, useRef, useState } from "react";
import { initTcb } from "@/lib/tcb";
import MozaiImage from "./MozaiImage";

type VerifyOtp = (p: { token: string }) => Promise<{ error: { message?: string } | null }>;

export default function AuthModal({
  onClose,
  onSignedIn,
}: {
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const [tab, setTab] = useState<"phone" | "email">("phone");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [agreed, setAgreed] = useState(false);
  const verifyRef = useRef<VerifyOtp | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const switchTab = (t: "phone" | "email") => { setTab(t); setErr(""); };

  // 发送验证码：手机号不存在时自动注册（shouldCreateUser），所以“登录”和“注册”是同一步。
  const sendCode = async () => {
    if (!/^1\d{10}$/.test(phone.trim())) { setErr("请填 11 位大陆手机号"); return; }
    if (busy || cooldown > 0) return;
    setBusy(true); setErr("");
    try {
      const app = await initTcb();
      if (!app) { setErr("云端未配置"); return; }
      const auth = app.auth({ persistence: "local" });
      const { data, error } = await auth.signInWithOtp({ phone: `+86${phone.trim()}`, options: { shouldCreateUser: true } });
      if (error || !data?.verifyOtp) { setErr(error?.message || "验证码发送失败，稍后再试"); return; }
      verifyRef.current = data.verifyOtp as VerifyOtp;
      setSent(true); setCode(""); setCooldown(60);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "出错了，再试一次");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!verifyRef.current) { setErr("请先获取验证码"); return; }
    if (!/^\d{4,8}$/.test(code.trim())) { setErr("请填短信里的验证码"); return; }
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const { error } = await verifyRef.current({ token: code.trim() });
      if (error) { setErr(error.message || "验证码不对或已过期"); return; }
      onSignedIn();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "出错了，再试一次");
    } finally {
      setBusy(false);
    }
  };

  const submitEmail = async () => {
    if (!email.trim() || password.length < 6) { setErr("请填邮箱，密码至少 6 位"); return; }
    setBusy(true); setErr("");
    try {
      const app = await initTcb();
      if (!app) { setErr("云端未配置"); return; }
      const auth = app.auth({ persistence: "local" });
      const { error: signInErr } = await auth.signInWithEmailAndPassword(email.trim(), password);
      if (!signInErr) { onSignedIn(); return; }
      const { error: signUpErr } = await auth.signUpWithEmailAndPassword(email.trim(), password);
      if (signUpErr) { setErr(signUpErr.message || "注册失败，邮箱可能已被使用"); return; }
      onSignedIn();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "出错了，再试一次");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-mask" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <MozaiImage mood="happy" size={64} />
        <h3>欢迎来翻页岛</h3>
        <p className="auth-hint">请家长用自己的手机号或邮箱登录。孩子的阅读记录会保存到云端，换手机也不会丢。</p>
        <div className="auth-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "phone"} className={tab === "phone" ? "auth-tab active" : "auth-tab"} onClick={() => switchTab("phone")}>手机验证码</button>
          <button role="tab" aria-selected={tab === "email"} className={tab === "email" ? "auth-tab active" : "auth-tab"} onClick={() => switchTab("email")}>邮箱</button>
        </div>
        {tab === "phone" ? <>
          <input type="tel" inputMode="numeric" maxLength={11} placeholder="手机号（未注册会自动注册）" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
          <div className="auth-code-row">
            <input type="text" inputMode="numeric" maxLength={8} placeholder="短信验证码" value={code} disabled={!sent} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && verifyCode()} />
            <button className="auth-send" disabled={busy || cooldown > 0 || !agreed} onClick={sendCode}>{cooldown > 0 ? `${cooldown}s 后重发` : sent ? "重新发送" : "获取验证码"}</button>
          </div>
          {err && <p className="auth-err">{err}</p>}
          <button className="auth-primary" disabled={busy || !sent || !agreed} onClick={verifyCode}>{busy ? "稍等…" : "登录 / 注册"}</button>
        </> : <>
          <input type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitEmail()} />
          {err && <p className="auth-err">{err}</p>}
          <button className="auth-primary" disabled={busy || !agreed} onClick={submitEmail}>{busy ? "稍等…" : "登录 / 注册"}</button>
        </>}
        <label className="auth-consent"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>我是孩子的监护人，已阅读并同意<a href="/privacy" target="_blank" rel="noopener noreferrer">《隐私政策》</a></span></label>
        <button className="auth-close" onClick={onClose}>先不登录，随便逛逛</button>
      </div>
    </div>
  );
}
