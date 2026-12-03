"use client";
import { useState } from "react";
import Link from "next/link";

const concepts = [
  { name: "01 · 云朵绘本", mood: "软萌、明亮、像一本会呼吸的绘本", bg: "#d8eff1", ink: "#345347", accent: "#f1aa63", title: "今天的故事，\n从你喜欢的开始。", scene: "cloud", caption: "在云朵和小岛之间，收藏每次读到的惊喜。" },
  { name: "02 · 纸感博物馆", mood: "安静、精致、有收藏感", bg: "#f0e8d8", ink: "#443d33", accent: "#b4764c", title: "把读过的故事，\n好好收藏。", scene: "paper", caption: "每一本书，都是一件值得珍藏的小作品。" },
  { name: "03 · 奇想航海", mood: "活泼、冒险、带一点探索感", bg: "#c9e4e7", ink: "#243f56", accent: "#ef9e55", title: "下一站，\n去故事里探险！", scene: "sea", caption: "沿着自己的航线出发，发现没见过的故事岛。" },
];

export default function Designs() {
  const [active, setActive] = useState(0);
  const design = concepts[active];
  return <main className={`concept-page concept-${design.scene}`} style={{ "--concept-bg": design.bg, "--concept-ink": design.ink, "--concept-accent": design.accent } as React.CSSProperties}>
    <header className="concept-top"><Link href="/">← 返回当前首页</Link><span>翻页岛 · 首页视觉提案</span></header>
    <nav className="concept-tabs" aria-label="选择设计方案">{concepts.map((item, i) => <button key={item.scene} className={active === i ? "selected" : ""} onClick={() => setActive(i)}>{item.name}</button>)}</nav>
    <div className="concept-stage"><div className="concept-phone"><div className="concept-status"><span>9:41</span><span>●●●　▰</span></div><div className="concept-brand"><span className="concept-mark">{design.scene === "paper" ? "书" : design.scene === "sea" ? "✦" : "页"}</span><span>翻页岛<small>和墨仔一起读书</small></span><button aria-label="我的书架">▤</button></div>
      <section className="concept-hero"><span className="concept-greeting">嗨，小读者　✿</span><h1>{design.title.split("\n").map((line) => <span key={line}>{line}</span>)}</h1><p>今天想读哪一本？</p><div className="concept-illustration"><div className="concept-sun"/><div className="concept-openbook"><i/><i/></div><div className="concept-island"><b/><b/><b/></div><div className="concept-mascot">●<small>墨仔</small></div>{design.scene === "sea" && <div className="concept-boat">⛵</div>}{design.scene === "cloud" && <div className="concept-cloud">☁</div>}</div><button className="concept-cta">带一本书来 <span>↗</span></button></section>
      <section className="concept-footprints"><div className="concept-section-head"><span>我的故事足迹</span><small>慢慢长成一片岛</small></div><div className="concept-islands"><span>🏝️<small>小王子</small></span><span>🌿<small>昆虫记</small></span><span>📚<small>神奇校车</small></span></div><div className="concept-note">“读到喜欢的地方，就把它留在这里。”</div></section><div className="concept-nav"><span>⌂<small>小岛</small></span><span>◉<small>书架</small></span><span>✧<small>足迹</small></span><span>☺<small>我的</small></span></div></div>
      <aside className="concept-description"><span className="concept-index">风格 {String(active + 1).padStart(2,"0")}</span><h2>{design.name.split(" · ")[1]}</h2><p>{design.mood}</p><blockquote>{design.caption}</blockquote><div className="concept-palette"><i/><i/><i/><i/></div><small>手机 App 首页概念 · 当前页面为独立预览，不会修改原首页</small></aside></div>
  </main>;
}
