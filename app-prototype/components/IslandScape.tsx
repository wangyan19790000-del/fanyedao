import { MockIsland } from "@/lib/flow";

// 单座岛：浮在浅海光晕里，岛上按 noteCount 长几棵小树。
// 界面不出现任何数字——noteCount 只决定画几棵树。
function Island({ island, delay }: { island: MockIsland; delay: number }) {
  const trees = Array.from({ length: Math.max(1, island.noteCount) });
  return (
    <div
      className="rise-in flex flex-col items-center gap-2"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="relative h-24 w-28">
        {/* 海面光晕 */}
        <div
          className="shimmer absolute bottom-0 left-1/2 h-7 w-28 -translate-x-1/2 rounded-full blur-[2px]"
          style={{ background: "radial-gradient(ellipse, var(--sea-soft), transparent 70%)" }}
        />
        {/* 岛身：圆丘，受光面亮、背光面深 */}
        <div
          className="absolute bottom-3 left-1/2 h-16 w-24 -translate-x-1/2"
          style={{
            background: "linear-gradient(160deg, var(--sand) 55%, var(--sand-dark))",
            borderRadius: "50% 50% 46% 46% / 62% 62% 40% 40%",
            boxShadow: "0 8px 18px -8px rgba(43,58,74,0.35)",
          }}
        />
        {/* 小树 */}
        {trees.map((_, i) => {
          const spread = (i - (trees.length - 1) / 2) * 15;
          return (
            <div
              key={i}
              className="absolute bottom-12"
              style={{ left: `calc(50% + ${spread}px)`, transform: "translateX(-50%)" }}
            >
              <div
                className="mx-auto h-5 w-5 rounded-full"
                style={{ background: "#5fae7a" }}
              />
              <div
                className="mx-auto h-3 w-1.5 rounded-sm"
                style={{ background: "#9a6b3f" }}
              />
            </div>
          );
        })}
      </div>
      <span className="text-sm" style={{ color: "var(--ink-soft)" }}>
        {island.bookTitle}
      </span>
    </div>
  );
}

export default function IslandScape({ islands }: { islands: MockIsland[] }) {
  return (
    <section className="flex flex-col items-center gap-7">
      <h1
        className="rise-in text-2xl font-bold tracking-wide"
        style={{ color: "var(--ink)" }}
      >
        我的翻页岛
      </h1>
      <div className="flex flex-wrap items-end justify-center gap-7 max-w-md">
        {islands.map((island, i) => (
          <Island key={island.id} island={island} delay={150 + i * 120} />
        ))}
      </div>
    </section>
  );
}
