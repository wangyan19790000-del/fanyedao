"use client";
import "./ReadingRitual.css";

// 首页的阅读仪式入口：只负责“开始”，选书、陪读计时、留下一页都走 page.tsx 里的现有流程。
// 「开始阅读」是接着读（有在读的书就续上，多本就让孩子挑一本），认新书走「带一本新书来」。
export default function ReadingRitual({ onStart, nextTitle }: { onStart: () => void; nextTitle?: string }) {
  return <section className="reading-ritual">
    <div className="ritual-copy">
      <span className="hand-label">给阅读一个轻轻的开始</span>
      <h2>{nextTitle ? `接着读《${nextTitle}》？` : "准备好翻开书了吗？"}</h2>
      <p>{nextTitle ? "想读多久都由你决定，想换一本也可以。" : "想读多久都由你决定，随时可以停下来。"}</p>
    </div>
    <button className="ritual-button" onClick={onStart}><span className="ritual-play">▶</span>开始阅读</button>
    <span className="ritual-mozai">不打卡也没关系，读书是你自己的时间。</span>
  </section>;
}
