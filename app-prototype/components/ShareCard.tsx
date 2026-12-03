"use client";
import MozaiImage from "./MozaiImage";

interface Props {
  bookTitle: string;
  note: string;
  onBack: () => void;
}

export default function ShareCard({ bookTitle, note, onBack }: Props) {
  return (
    <div className="rise-in flex flex-col items-center gap-6">
      {/* 可晒卡片 */}
      <div
        className="relative flex w-80 flex-col items-center gap-5 overflow-hidden rounded-[28px] px-7 pb-8 pt-10"
        style={{
          background: "linear-gradient(170deg, #eaf6fd 0%, #ffffff 55%, #e7f7f1 100%)",
          boxShadow: "0 24px 50px -18px rgba(43,58,74,0.4)",
        }}
      >
        {/* 卡片顶部小太阳 */}
        <div
          className="absolute -right-6 -top-6 h-24 w-24 rounded-full"
          style={{ background: "radial-gradient(circle, #fff6df, var(--sun))", opacity: 0.8 }}
        />
        <MozaiImage mood="happy" size={76} />
        <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
          我在《{bookTitle}》里留下了一句话
        </p>
        <p
          className="text-center text-xl font-medium leading-relaxed"
          style={{ color: "var(--ink)" }}
        >
          “{note}”
        </p>
        {/* 一座小岛收尾：圆丘 + 一棵小树 */}
        <div className="relative h-12 w-24">
          <div
            className="absolute bottom-0 left-1/2 h-8 w-20 -translate-x-1/2"
            style={{
              background: "linear-gradient(160deg, var(--sand) 55%, var(--sand-dark))",
              borderRadius: "50% 50% 46% 46% / 70% 70% 40% 40%",
            }}
          />
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
            <div className="mx-auto h-4 w-4 rounded-full" style={{ background: "#5fae7a" }} />
            <div className="mx-auto h-2.5 w-1.5 rounded-sm" style={{ background: "#9a6b3f" }} />
          </div>
        </div>
        <p className="text-xs tracking-wide" style={{ color: "var(--ink-soft)" }}>
          翻页岛 · 和墨仔一起读书
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => alert("阶段1会把这张卡片存成图片到相册")}
          className="rounded-full px-6 py-3 text-base font-medium text-white transition-transform active:scale-95"
          style={{ background: "var(--ink)", boxShadow: "0 8px 20px -10px rgba(43,58,74,0.5)" }}
        >
          保存这张卡片
        </button>
        <button
          onClick={onBack}
          className="rounded-full bg-white px-6 py-3 text-base font-medium transition-transform active:scale-95"
          style={{ color: "var(--ink)", boxShadow: "0 8px 20px -12px rgba(43,58,74,0.3)" }}
        >
          回到我的岛
        </button>
      </div>
    </div>
  );
}
