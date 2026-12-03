"use client";
import { useState } from "react";
import MozaiImage from "./MozaiImage";

interface Props {
  prompt: string;
  onSubmit: (text: string) => void;
}

export default function NoteSheet({ prompt, onSubmit }: Props) {
  const [text, setText] = useState("");
  return (
    <div className="rise-in flex w-full max-w-sm flex-col items-center gap-5">
      <div className="flex items-center gap-3">
        <MozaiImage mood="think" size={64} />
        <p className="max-w-[12rem] text-base leading-relaxed" style={{ color: "var(--ink)" }}>
          {prompt}
        </p>
      </div>

      {/* 拍照占位 */}
      <button
        className="flex h-32 w-32 flex-col items-center justify-center gap-1 rounded-3xl bg-white/70 text-sm transition-transform active:scale-95"
        style={{ color: "var(--ink-soft)", border: "2px dashed var(--sea)" }}
      >
        <span className="text-2xl">📷</span>
        拍一页
      </button>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="就说一句话，随便说"
        className="w-full rounded-full bg-white px-5 py-3.5 text-lg outline-none"
        style={{ color: "var(--ink)", boxShadow: "0 8px 20px -12px rgba(43,58,74,0.3)" }}
      />

      <button
        disabled={!text.trim()}
        onClick={() => onSubmit(text.trim())}
        className="rounded-full px-7 py-3.5 text-lg font-medium text-white transition-transform active:scale-95 disabled:opacity-40"
        style={{ background: "var(--sand-dark)", boxShadow: "0 10px 24px -10px rgba(245,154,68,0.6)" }}
      >
        交给墨仔
      </button>
    </div>
  );
}
