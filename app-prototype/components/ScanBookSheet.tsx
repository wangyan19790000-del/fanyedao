import { MockBook } from "@/lib/flow";
import MozaiImage from "./MozaiImage";

interface Props {
  book: MockBook;
  onConfirm: () => void;
}

export default function ScanBookSheet({ book, onConfirm }: Props) {
  return (
    <div className="rise-in flex w-full max-w-sm flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <MozaiImage mood="wow" size={72} />
        <p className="text-base" style={{ color: "var(--ink-soft)" }}>
          扫到这本啦，是它吗？
        </p>
      </div>

      {/* 立体书本 */}
      <div className="relative">
        <div
          className="flex h-48 w-36 flex-col justify-end rounded-r-lg rounded-l-sm p-4"
          style={{
            background: `linear-gradient(135deg, ${book.coverColor}, #ffe6a3)`,
            boxShadow: "0 18px 36px -14px rgba(43,58,74,0.45)",
          }}
        >
          {/* 书脊暗边 */}
          <div
            className="absolute left-0 top-0 h-full w-2 rounded-l-sm"
            style={{ background: "rgba(43,58,74,0.18)" }}
          />
          <span className="text-lg font-bold leading-snug" style={{ color: "var(--ink)" }}>
            {book.title}
          </span>
        </div>
      </div>

      <div className="text-center">
        <p className="text-lg font-medium" style={{ color: "var(--ink)" }}>
          {book.title}
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-soft)" }}>
          {book.author} · {book.category}
        </p>
      </div>

      <button
        onClick={onConfirm}
        className="rounded-full px-7 py-3.5 text-lg font-medium text-white transition-transform active:scale-95"
        style={{ background: "var(--ink)", boxShadow: "0 10px 24px -10px rgba(43,58,74,0.5)" }}
      >
        就是它，去留一句话
      </button>
    </div>
  );
}
