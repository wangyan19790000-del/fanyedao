"use client";
import { useEffect, useRef } from "react";
import type { Html5Qrcode } from "html5-qrcode";

// 调摄像头扫 ISBN 条形码。扫到一个合法码即回调 onScan 并自动关闭。
// 失败/无相机时通过 onError 上报，由父组件引导改用手输。
export default function IsbnScanner({
  onScan,
  onClose,
  onError,
}: {
  onScan: (code: string) => void;
  onClose: () => void;
  onError: (msg: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const doneRef = useRef(false); // 防止扫到后重复触发

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    el.id = el.id || "isbn-reader";
    let cancelled = false;

    // 浏览器内动态加载，避开 SSR 期访问 navigator/document 导致预渲染崩溃
    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (cancelled) return;
      const scanner = new Html5Qrcode(el.id, { verbose: false });
      scannerRef.current = scanner;
      scanner
        .start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 160 } },
          (decoded) => {
            if (doneRef.current) return;
            doneRef.current = true;
            onScan(decoded.trim());
          },
          () => {} // 单帧未识别是常态，忽略
        )
        .catch(() => onError("打不开相机，换成手动输入书号也一样。"));
    });

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      if (s) s.stop().then(() => s.clear()).catch(() => {});
    };
  }, [onScan, onError]);

  return (
    <div className="scanner-overlay">
      <div className="scanner-box">
        <div ref={ref} className="scanner-view" />
        <p className="scanner-hint">把书背面的条形码对准框里</p>
        <button className="soft-button" onClick={onClose}>
          先不扫了
        </button>
      </div>
    </div>
  );
}
