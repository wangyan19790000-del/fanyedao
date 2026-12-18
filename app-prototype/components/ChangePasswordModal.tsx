"use client";
import { useState } from "react";
import { initTcb } from "@/lib/tcb";
import { describeAuthError } from "./AuthModal";

// 已登录用户用旧密码改新密码（resetPasswordForOld）。
export default function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!oldPwd) { setErr("请填旧密码"); return; }
    if (newPwd.length < 6) { setErr("新密码至少 6 位"); return; }
    if (newPwd !== again) { setErr("两次输入的新密码不一样"); return; }
    if (newPwd === oldPwd) { setErr("新密码不能和旧密码一样"); return; }
    setBusy(true); setErr("");
    try {
      const app = await initTcb();
      if (!app) { setErr("云端未配置"); return; }
      const { error } = await app.auth({ persistence: "local" }).resetPasswordForOld({ old_password: oldPwd, new_password: newPwd });
      if (error) { setErr(describeAuthError(error, "旧密码不对，或登录已过期，请重新登录")); return; }
      setDone(true);
    } catch (e: unknown) {
      setErr(describeAuthError(e, "出错了，再试一次"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-mask" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <h3>修改密码</h3>
        {done ? <>
          <p className="auth-hint">密码已经改好啦，下次用新密码登录。</p>
          <button className="auth-primary" onClick={onClose}>好的</button>
        </> : <>
          <input type="password" placeholder="旧密码" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)} />
          <input type="password" placeholder="新密码（至少 6 位）" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
          <input type="password" placeholder="再输一次新密码" value={again} onChange={(e) => setAgain(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          {err && <p className="auth-err">{err}</p>}
          <button className="auth-primary" disabled={busy} onClick={submit}>{busy ? "稍等…" : "确认修改"}</button>
          <button className="auth-close" onClick={onClose}>取消</button>
        </>}
      </div>
    </div>
  );
}
