"use client";
import MozaiImage, { MozaiMood } from "./MozaiImage";

interface MozaiProps {
  line: string; // 墨仔要说的一句话
  choices?: string[]; // 轻选项，可无
  onChoice?: (c: string) => void;
  size?: number;
  mood?: MozaiMood; // 墨仔表情
}

export default function Mozai({ line, choices, onChoice, size = 120, mood = "happy" }: MozaiProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <MozaiImage mood={mood} size={size} />
      <div className="relative max-w-xs text-center">
        <div
          className="rounded-[26px] bg-white px-6 py-4 text-lg leading-relaxed"
          style={{
            color: "var(--ink)",
            boxShadow: "0 10px 30px -12px rgba(43,58,74,0.25)",
          }}
        >
          {line}
        </div>
        <div
          className="absolute left-1/2 -top-2 h-4 w-4 -translate-x-1/2 rotate-45 bg-white"
          aria-hidden
        />
      </div>
      {choices && choices.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2.5">
          {choices.map((c) => (
            <button
              key={c}
              onClick={() => onChoice?.(c)}
              className="rounded-full px-5 py-2.5 text-base font-medium transition-transform active:scale-95"
              style={{
                background: "var(--cloud)",
                color: "var(--ink)",
                boxShadow: "0 6px 16px -8px rgba(43,58,74,0.3)",
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
