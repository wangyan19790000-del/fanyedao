"use client";
import { useEffect, useState } from "react";
import MozaiImage from "@/components/MozaiImage";
import AuthModal from "@/components/AuthModal";
import ChangePasswordModal from "@/components/ChangePasswordModal";
import IsbnScanner from "@/components/IsbnScanner";
import { existingIslands, mozaiLines } from "@/lib/mockData";
import ReadingRitual from "@/components/ReadingRitual";
import { buildCatchReply, getPrompts, guessCategory, readTimeRemark } from "@/lib/mozaiReplies";
import { currentUser, tcbApp } from "@/lib/tcb";
import { listEntries, addEntry, deleteEntry, type Entry } from "@/lib/entriesStore";
import { listBooks, addBook, updateBook, type ReadingBook } from "@/lib/booksStore";

type Step = "home" | "book" | "reading" | "timeDone" | "note" | "reply" | "share" | "library" | "pickBook";
const palette = ["#f3bd68", "#91c8b7", "#9cadd5", "#df9987", "#d5bd78"];

export default function Home() {
  const [step, setStep] = useState<Step>("home");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [books, setBooks] = useState<ReadingBook[]>([]);
  const [currentBook, setCurrentBook] = useState<ReadingBook | null>(null); // 这次陪读读的是哪本
  const [pendingFinished, setPendingFinished] = useState(false); // 这次结束时孩子说没说「读完了」
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [selected, setSelected] = useState<Entry | null>(null);
  const [reply, setReply] = useState("");
  const [promptIndex, setPromptIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ageBand, setAgeBand] = useState<"low" | "mid" | "high" | "">("");
  const [missDays, setMissDays] = useState(0);
  const [isbn, setIsbn] = useState("");
  const [cover, setCover] = useState("");
  const [metaCategory, setMetaCategory] = useState("");
  const [scanning, setScanning] = useState(false);
  const [looking, setLooking] = useState(false);
  const [lookMsg, setLookMsg] = useState("");
  const [readStartAt, setReadStartAt] = useState(0); // 陪读开始时间戳，不渲染
  const [readMinutes, setReadMinutes] = useState(0); // 本次读时长（分钟），随记录存库
  const [tick, setTick] = useState(0); // 陪读页每秒刷新一次小计时；时长始终用时间戳相减，不累加
  useEffect(() => {
    if (step !== "reading") return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step]);
  const readClock = readStartAt && tick >= readStartAt ? (() => { const s = Math.floor((tick - readStartAt) / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; })() : "00:00";

  // 手输或扫码拿到 ISBN 后，统一走后端查书：命中则回填书名/作者/封面/分类，查不到则提示手填。
  const lookupIsbn = async (code: string) => {
    setScanning(false);
    setLooking(true);
    setLookMsg("");
    try {
      const res = await fetch(`/api/book/${encodeURIComponent(code.trim())}`);
      if (res.status === 400) { setLookMsg("这串书号好像不太对，再看看或直接手动填书名。"); return; }
      const meta = await res.json();
      setIsbn(meta.isbn || code.trim());
      if (meta.metaSource === "placeholder" || !meta.title) {
        setLookMsg("没查到这本书，手动填个书名就好，不影响。");
        return;
      }
      setTitle(meta.title);
      setAuthor(meta.author || "");
      setCover(meta.coverUrl || "");
      setMetaCategory(meta.category || "");
      setLookMsg(`找到啦：《${meta.title}》，不对的话可以改。`);
    } catch {
      setLookMsg("网络有点卡，手动填书名也一样能记录。");
    } finally {
      setLooking(false);
    }
  };

  // 读取已选年级 + 计算距上次来访几天（惦记机制）。
  // localStorage 是仅客户端的外部系统，SSR 期不存在，只能在挂载后读入并同步到 state——
  // 这正是 effect 的用途；此处 setState 为一次性初始化，非级联渲染，故定向关闭该规则。
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAgeBand((localStorage.getItem("fanyedao.ageBand.v1") as "low" | "mid" | "high") || "");
      const last = localStorage.getItem("fanyedao.lastVisit.v1");
      if (last) {
        const days = Math.floor((Date.now() - Number(last)) / 86400000);
        if (days >= 2) setMissDays(days);
      }
      localStorage.setItem("fanyedao.lastVisit.v1", String(Date.now()));
    } catch {}
  }, []);
  const chooseAge = (b: "low" | "mid" | "high") => {
    setAgeBand(b);
    try { localStorage.setItem("fanyedao.ageBand.v1", b); } catch {}
  };

  const refresh = async () => { const [e, b] = await Promise.all([listEntries(), listBooks()]); setEntries(e); setBooks(b); setReady(true); };
  // 读取当前登录态，更新页头展示名。挂载时和登录成功后都要调用。
  const loadAccount = async () => {
    const user = await currentUser();
    // 优先邮箱前缀，其次昵称、手机号
    setAccount(user ? (user.email ? user.email.split("@")[0] : user.name || user.phone || "我") : null);
  };
  // 挂载时初始化 TCB，读登录态和已有记录。
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    (async () => {
      await loadAccount();
      refresh();
    })();
  }, []);
  // 「带一本新书来」：永远走认书流程，清掉上一本在读的书
  const startBook = () => { setCurrentBook(null); setPendingFinished(false); setTitle(""); setAuthor(""); setNote(""); setPhoto(""); setIsbn(""); setCover(""); setMetaCategory(""); setLookMsg(""); setReadStartAt(0); setReadMinutes(0); setStep("book"); };
  // 接着读书架上的一本书：直接进陪读页，不再走认书
  const resumeBook = (book: ReadingBook) => {
    const now = new Date().toISOString();
    setCurrentBook({ ...book, lastReadAt: now });
    setTitle(book.title); setAuthor(book.author || ""); setIsbn(book.isbn || ""); setCover(book.cover || ""); setMetaCategory(book.category || "");
    setNote(""); setPhoto(""); setLookMsg(""); setPendingFinished(false);
    setReadStartAt(Date.now()); setReadMinutes(0);
    setBooks((items) => items.map((b) => (b.id === book.id ? { ...b, lastReadAt: now } : b)));
    updateBook(book.id, { lastReadAt: now });
    setStep("reading");
  };
  // 「开始阅读」= 接着读：没有在读的书才去认新书；在读两本以上让孩子挑今天读哪本
  const beginReading = () => {
    if (readingBooks.length === 0) { startBook(); return; }
    if (readingBooks.length === 1) { resumeBook(readingBooks[0]); return; }
    setStep("pickBook");
  };
  // 认完书开始读：书在开始读这一刻就记到书架上（同名/同书号的书复用，重读也算接着读）
  const startReading = async () => {
    const now = new Date().toISOString();
    const t = title.trim();
    const existing = books.find((b) => (isbn.trim() && b.isbn && b.isbn === isbn.trim()) || b.title.trim() === t);
    let book: ReadingBook;
    if (existing) {
      const patch = { title: t, author: author.trim() || existing.author, isbn: isbn.trim() || existing.isbn || "", cover: cover || existing.cover || "", category: metaCategory || existing.category || "", status: "reading" as const, lastReadAt: now, finishedAt: "" };
      book = { ...existing, ...patch, finishedAt: undefined };
      setBooks((items) => items.map((b) => (b.id === existing.id ? book : b)));
      updateBook(existing.id, patch);
    } else {
      book = await addBook({ title: t, author: author.trim(), isbn: isbn.trim(), coverUrl: cover, category: metaCategory || guessCategory(t) });
      setBooks((items) => [book, ...items]);
    }
    setCurrentBook(book);
    setTitle(book.title); setAuthor(book.author || ""); setIsbn(book.isbn || ""); setCover(book.cover || ""); setMetaCategory(book.category || "");
    setPendingFinished(false);
    setReadStartAt(Date.now()); setReadMinutes(0);
    setStep("reading");
  };
  // 在书架上直接标记「读完了」（书是在 App 外读完的时候用）
  const markFinished = (book: ReadingBook) => {
    const now = new Date().toISOString();
    setBooks((items) => items.map((b) => (b.id === book.id ? { ...b, status: "finished", finishedAt: now } : b)));
    updateBook(book.id, { status: "finished", finishedAt: now });
  };
  // 按「读完了」：算分钟、存入 state，进结束呈现页
  const finishReading = () => { const m = readStartAt ? Math.round((Date.now() - readStartAt) / 60000) : 0; setReadMinutes(m); setStep("timeDone"); };
  const saveEntry = async () => {
    if (!title.trim() || !note.trim() || saving) return;
    const band = (typeof localStorage !== "undefined" && (localStorage.getItem("fanyedao.ageBand.v1") as "low" | "mid" | "high")) || "mid";
    const category = metaCategory || guessCategory(title.trim());
    setSaving(true);
    const entry = await addEntry(
      { title: title.trim(), author: author.trim() || "", note: note.trim(), category, ageBand: band, isbn, coverUrl: cover, readMinutes, bookId: currentBook?.id },
      photo || undefined
    );
    // 写完这一句，书的状态跟着变：说读完了就移到「读过的书」，没说就继续留在「最近在读」
    if (currentBook) {
      const now = new Date().toISOString();
      const patch = pendingFinished ? { status: "finished" as const, finishedAt: now, lastReadAt: now } : { lastReadAt: now };
      setBooks((items) => items.map((b) => (b.id === currentBook.id ? { ...b, ...patch } : b)));
      await updateBook(currentBook.id, patch);
      setCurrentBook({ ...currentBook, ...patch });
      setPendingFinished(false);
    }
    // 墨仔接住：优先走后端 AI（读懂这句话再回应），网络/接口挂了用本地模板兜底，绝不卡住流程。
    // 等待期保持 saving 态（按钮显示"墨仔在听…"），避免用户以为卡死。
    let catchReply = buildCatchReply(band, category, note.trim());
    try {
      const res = await fetch("/api/mozai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: note.trim(), title: title.trim(), category, ageBand: band }),
      });
      if (res.ok) { const d = await res.json(); if (d.reply) catchReply = d.reply; }
    } catch {}
    setSaving(false);
    setReply(catchReply);
    setSelected(entry);
    setEntries((items) => [entry, ...items]);
    setStep("reply");
  };
  const islands = [...entries.reduce((map, item) => { const current = map.get(item.title); map.set(item.title, { id: item.title, bookTitle: item.title, noteCount: (current?.noteCount ?? 0) + 1 }); return map; }, new Map<string, { id:string; bookTitle:string; noteCount:number }>()).values()];
  const allIslands = [...islands, ...existingIslands.filter((old) => !islands.some((island) => island.bookTitle === old.bookTitle))];
  // 话题随书的类别变化：扫到的用元数据分类，手输的按书名猜。书名未定时用通用题。
  const prompts = getPrompts(metaCategory || (title.trim() ? guessCategory(title.trim()) : "通用"));
  // 跨域加载封面：成功返回已解码图，失败/超时返回 null。设 crossOrigin 避免污染 canvas；
  // 图床若无 CORS 头则 onerror，静默跳过，绝不让封面拖垮整张卡的导出。
  const loadCover = (url: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 4000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = url;
    });

  // 圆角矩形裁剪区域内等比填满绘制一张图（object-fit: cover 效果）。
  const drawCovered = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.clip();
    const s = Math.max(w / img.width, h / img.height);
    const dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  };

  const share = async () => {
    if (!selected) return;
    const canvas = document.createElement("canvas"); canvas.width = 900; canvas.height = 1200;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 900, 1200); grad.addColorStop(0, "#f9e7bd"); grad.addColorStop(.55, "#f5f1df"); grad.addColorStop(1, "#dcebdc"); ctx.fillStyle = grad; ctx.fillRect(0,0,900,1200);
    ctx.fillStyle = "#49634f"; ctx.textAlign = "center"; ctx.font = "600 34px sans-serif"; ctx.fillText("我的阅读片刻",450,110);
    ctx.font = "700 50px sans-serif"; ctx.fillText(`《${selected.title}》`,450,185);
    // 并行加载孩子拍的照片与书封面（都可能是跨域签名 URL），任一失败静默跳过。
    const [photo, cover] = await Promise.all([
      selected.photo ? loadCover(selected.photo) : Promise.resolve(null),
      selected.cover ? loadCover(selected.cover) : Promise.resolve(null),
    ]);
    let y = 240;
    // 照片是卡片主角：有则居中大图（560×560 方框，圆角裁切）
    if (photo) {
      const size = 560, x = 450 - size / 2;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.16)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
      drawCovered(ctx, photo, x, y, size, size, 28); ctx.restore();
      y += size + 46;
    } else if (cover) {
      // 没拍照但有封面：画封面（220×300）
      const bw = 220, bh = 300, ratio = Math.min(bw / cover.width, bh / cover.height);
      const w = cover.width * ratio, h = cover.height * ratio, x = 450 - w / 2;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
      ctx.drawImage(cover, x, y, w, h); ctx.restore();
      y += h + 56;
    } else {
      y = 340;
    }
    ctx.fillStyle="#627761"; ctx.font="34px sans-serif"; const words=`“${selected.note}”`; const lines: string[]=[]; let line=""; for(const char of words){if(ctx.measureText(line+char).width>640){lines.push(line);line=char}else line+=char} if(line)lines.push(line); lines.slice(0,4).forEach((value,i)=>ctx.fillText(value,450,y+i*60));
    ctx.font="80px sans-serif";ctx.fillText("🌱",450,1055);ctx.font="28px sans-serif";ctx.fillText("翻页岛 · 和墨仔一起读书",450,1135);
    try {
      const link=document.createElement("a");link.download=`翻页岛-${selected.title}.png`;link.href=canvas.toDataURL("image/png");link.click();
    } catch { alert("图片生成失败了，再试一次？"); }
  };

  const fmtDay = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("zh-CN", { month: "long", day: "numeric" }) : "");
  const readingBooks = books.filter((b) => b.status === "reading").sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
  const finishedBooks = books.filter((b) => b.status === "finished").sort((a, b) => (b.finishedAt || "").localeCompare(a.finishedAt || ""));
  // 一本书的笔记：新笔记带 bookId；老笔记没有 bookId，按书名归到这本书
  const notesOfBook = (book: ReadingBook) => entries.filter((e) => (e.bookId ? e.bookId === book.id : e.title === book.title));
  const bookTitles = new Set(books.map((b) => b.title));
  const bookIds = new Set(books.map((b) => b.id));
  // 老数据：只有笔记、没有书档案的，按书名归成「读过的书」，不让旧记录消失
  const legacyBooks = [...entries.reduce((map, e) => {
    if (e.bookId ? bookIds.has(e.bookId) : bookTitles.has(e.title)) return map;
    const list = map.get(e.title) ?? [];
    list.push(e);
    map.set(e.title, list);
    return map;
  }, new Map<string, Entry[]>())].map(([t, list]) => ({ title: t, author: list.find((e) => e.author)?.author || "", cover: list.find((e) => e.cover)?.cover || "", notes: list }));
  // 一条笔记属于哪本书（新笔记看 bookId，老笔记按书名找）
  const bookForEntry = (entry: Entry) => books.find((b) => (entry.bookId ? b.id === entry.bookId : b.title === entry.title)) ?? null;
  const noteRow = (entry: Entry) => <div key={entry.id} className="entry-item"><button className="entry-open" onClick={()=>{setSelected(entry);setCurrentBook(bookForEntry(entry));setPendingFinished(false);setStep("share")}}><span className="shelf-note-text"><small>{entry.date}</small><em>“{entry.note}”</em></span></button><button className="entry-delete" aria-label={`删除${entry.title}记录`} onClick={()=>{if(confirm(`要移除《${entry.title}》这条记录吗？`)){deleteEntry(entry.id);setEntries(items=>items.filter(item=>item.id!==entry.id))}}}>×</button></div>;

  return <main className="storybook">
    <div className="sky-art" aria-hidden="true"><span className="sun-art"/><span className="cloud-art cloud-one"/><span className="cloud-art cloud-two"/><span className="hill hill-back"/><span className="hill hill-front"/><span className="water-art"/></div>
    <header className="story-header"><a className="story-logo" href="#" onClick={(e) => {e.preventDefault();setStep("home");}}><span className="logo-symbol">页</span><span>翻页岛<small>一个装着故事的小地方</small></span></a><div style={{display:"flex",gap:10,alignItems:"center"}}>{account ? <><button className="header-note" onClick={()=>setShowChangePwd(true)}>{account}　改密码</button><button className="header-note" onClick={async()=>{const app=tcbApp();if(app)await app.auth({persistence:"local"}).signOut();setAccount(null);refresh();}}>登出</button></> : <button className="header-note" onClick={()=>setShowAuth(true)}>登录</button>}<button className="header-note" onClick={() => setStep("library")}>我的书架　↗</button></div></header>
    {showChangePwd && <ChangePasswordModal onClose={()=>setShowChangePwd(false)} />}
    {showAuth && <AuthModal onClose={()=>setShowAuth(false)} onSignedIn={async()=>{setShowAuth(false);await loadAccount();refresh();}} />}
    {scanning && <IsbnScanner onScan={lookupIsbn} onClose={()=>setScanning(false)} onError={(m)=>{setScanning(false);setLookMsg(m)}} />}
    {step === "home" && <div className="story-home">
      <ReadingRitual onStart={beginReading} nextTitle={readingBooks[0]?.title} />
      <section className="story-hero"><div className="hero-copy"><span className="hand-label">嗨，小读者</span><h1>故事还在<br/><i>等你翻开。</i></h1><p>找个舒服的位置，读到哪里都可以。</p><button className="read-button" onClick={startBook}>带一本新书来 <span>↗</span></button></div><div className="hero-book" aria-label="一本打开的书"><div className="book-page page-left"><span>从前，<br/>有一座小小的岛。</span></div><div className="book-page page-right"><span>风把故事<br/>轻轻吹来了。</span></div><div className="book-spine"/></div><div className="hero-doodle">✳<small>随你读</small></div></section>
      <section className="island-section"><div className="section-title"><div><span className="hand-label">你的故事收藏</span><h2>读过的书，变成了小岛</h2></div><span className="section-aside">点开一本书，接着留下新发现</span></div><div className="island-world"><div className="island-row">{allIslands.map((island, i) => <button className="island-item" key={island.id} onClick={() => {const book=books.find(b=>b.title===island.bookTitle);if(book){resumeBook(book);return}const found=entries.find(e=>e.title===island.bookTitle);setCurrentBook(null);setPendingFinished(false);setReadStartAt(0);setReadMinutes(0);setTitle(island.bookTitle);setAuthor(found?.author||"");setNote("");setPhoto("");setStep(found?"note":"book")}}><span className="island-shape" style={{background:`linear-gradient(150deg,${palette[i%palette.length]},#e7d7a5)`}}><i/><i/><i/></span><span>{island.bookTitle}</span><small>{entries.some(e=>e.title===island.bookTitle)?"继续阅读":"开始读这本"}</small></button>)}</div><div className="world-mozai"><MozaiImage mood={missDays>=2&&entries.length?"miss":"happy"} size={78}/><span>{missDays>=2&&entries.length ? mozaiLines.miss[0] : entries.length ? "点开书岛，继续告诉我你的新发现。" : mozaiLines.ignite[0]}</span></div></div></section>
      <footer className="story-footer"><span>翻页岛 · 和墨仔一起读书</span><span>慢慢来，故事不着急。</span></footer>
    </div>}
    {step !== "home" && <><button className="back-link" onClick={() => setStep("home")}>← 回到小岛</button><div className="flow-content">
      {step === "book" && !ageBand && <section className="app-panel"><div className="panel-mozai"><MozaiImage mood="happy" size={62}/><div><span className="hand-label">先让墨仔认识你</span><p>你现在读几年级呀？墨仔好决定用什么方式和你聊天。</p></div></div><div className="age-pick">{([["low","1-2年级"],["mid","3-4年级"],["high","5-6年级"]] as const).map(([v,label])=><button key={v} className="age-option" onClick={()=>chooseAge(v)}>{label}</button>)}</div><p className="panel-hint">选错了也没关系，以后能在设置里改。</p></section>}
      {step === "book" && ageBand && <section className="app-panel"><span className="hand-label">先认识这本书</span><h2>今天带来哪本书？</h2><p className="panel-hint">扫一下书背面的条形码，墨仔帮你认；也可以直接手写。</p>
        <div className="isbn-row"><button className="scan-button" onClick={()=>{setLookMsg("");setScanning(true)}}>📷 扫书号</button><input className="isbn-input" value={isbn} onChange={e=>setIsbn(e.target.value)} placeholder="或手输 ISBN 书号" inputMode="numeric" /><button className="soft-button" disabled={looking||!isbn.trim()} onClick={()=>lookupIsbn(isbn)}>{looking?"找…":"查书"}</button></div>
        {lookMsg && <p className="look-msg">{lookMsg}</p>}
        <div className="book-fill">{cover && <img className="book-cover" src={cover} alt="封面" />}<div className="book-fields"><label className="field-label">书名 <input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="例如：夏洛的网" /></label><label className="field-label">作者 <input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="知道的话就填上" /></label></div></div>
        <div className="panel-actions"><button className="soft-button" onClick={()=>setStep("home")}>先不记了</button><button className="primary-button" disabled={!title.trim()} onClick={startReading}>就是这本，开始读　→</button></div></section>}
      {step === "reading" && <section className="app-panel reading-panel"><div className="reading-mozai"><MozaiImage mood="think" size={120}/></div><span className="hand-label">我陪着你</span><h2>我陪你读《{title}》</h2><p className="reading-hint">好，我在这里等你。<br/>读到哪儿都可以。</p><small className="reading-clock" aria-label="已陪读时间">{readClock}</small><div className="panel-actions"><button className="soft-button" onClick={()=>setStep("home")}>先不读了</button><button className="primary-button" onClick={finishReading}>先读到这里　→</button></div></section>}
      {step === "timeDone" && <section className="app-panel reply-panel"><MozaiImage mood="happy" size={92}/><span className="hand-label">读到这里啦</span><h2>{readTimeRemark(readMinutes)}</h2><p>刚刚那段时间，是你和《{title}》一起度过的。</p><p className="finish-ask">这本《{title}》读完了吗？</p><div className="panel-actions"><button className="soft-button" onClick={()=>{setPendingFinished(false);setStep("note")}}>还没读完</button><button className="primary-button" onClick={()=>{setPendingFinished(true);setStep("note")}}>读完了　→</button></div><button className="text-link" onClick={()=>setStep("reading")}>再读一会儿</button></section>}
      {step === "pickBook" && <section className="app-panel"><span className="hand-label">接着上次的读</span><h2>今天想读哪本？</h2><p className="panel-hint">在读的书都在这儿，挑一本接着读。</p><div className="book-pick-list">{readingBooks.map(book=><button key={book.id} className="book-pick" onClick={()=>resumeBook(book)}>{book.cover?<img className="entry-cover-img" src={book.cover} alt="封面"/>:<span className="entry-cover" style={{background:palette[book.title.length%palette.length]}}>{book.title.slice(0,1)}</span>}<span className="book-pick-info"><b>{book.title}</b><small>{book.author||"在读"} · 上次读 {fmtDay(book.lastReadAt)}</small></span><em>继续读</em></button>)}</div><div className="panel-actions"><button className="soft-button" onClick={()=>setStep("home")}>先不读</button><button className="primary-button" onClick={startBook}>带一本新书来　＋</button></div></section>}
      {step === "note" && <section className="app-panel"><div className="panel-mozai"><MozaiImage mood="think" size={62}/><div><span className="hand-label">挑一个你想聊的话题</span><p>{prompts[promptIndex]}</p></div></div><div className="prompt-chips">{prompts.map((item,i)=><button className={promptIndex===i?"prompt-chip active":"prompt-chip"} key={item} onClick={()=>setPromptIndex(i)}>话题 {i+1}</button>)}</div><label className="photo-pick">{photo ? <img src={photo} alt="阅读照片预览"/> : <><b>＋</b><span>拍一页 / 选一张照片</span><small>只有你自己看得到这张照片</small></>}<input type="file" accept="image/*" capture="environment" onChange={e=>{const file=e.target.files?.[0];if(file){const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result));reader.readAsDataURL(file)}}}/></label><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="一句话就好，想到什么说什么……" rows={3}/><div className="panel-actions"><button className="soft-button" onClick={()=>setStep(readStartAt?"timeDone":"book")}>上一步</button><button className="primary-button" disabled={!note.trim()||saving} onClick={saveEntry}>{saving?"墨仔在听…":"交给墨仔　→"}</button></div></section>}
      {step === "reply" && selected && <section className="app-panel reply-panel"><MozaiImage mood="talk" size={92}/><span className="hand-label">墨仔听见啦</span><h2>{reply || "我把你的话收好啦。"}</h2><blockquote>“{selected.note}”</blockquote><p>我把这句话放到《{selected.title}》的小岛上啦。下次读到新地方，再来告诉我。</p><div className="panel-actions"><button className="soft-button" onClick={()=>setStep("home")}>回到小岛</button><button className="primary-button" onClick={()=>setStep("share")}>看看我的阅读卡　→</button></div></section>}
      {step === "share" && selected && <section className="app-panel share-panel"><div className="share-art"><span className="hand-label">我的阅读片刻</span><MozaiImage mood="happy" size={72}/>{selected.cover&&<img className="share-cover" src={selected.cover} alt="封面"/>}<h2>《{selected.title}》</h2>{selected.author&&<small>{selected.author}</small>}{selected.photo&&<img className="share-photo" src={selected.photo} alt="阅读记录"/>}<blockquote>“{selected.note}”</blockquote><div className="mini-island">🌱</div><small>翻页岛 · 和墨仔一起读书</small></div><div className="panel-actions"><button className="soft-button" onClick={()=>{setTitle(selected.title);setAuthor(selected.author);setNote("");setPhoto("");setCurrentBook(bookForEntry(selected));setPendingFinished(false);setReadStartAt(0);setReadMinutes(0);setStep("note")}}>继续记录</button><button className="primary-button" onClick={share}>下载阅读卡图片</button></div></section>}
      {step === "library" && <section className="app-panel library-panel"><span className="hand-label">慢慢收集的故事</span><h2>我的书架</h2>{readingBooks.length===0&&finishedBooks.length===0&&legacyBooks.length===0&&<p className="panel-hint">还没有留下阅读记录。读到喜欢的地方，再带本书来吧。</p>}{readingBooks.length>0&&<><h3 className="shelf-title">最近在读</h3><div className="shelf-list">{readingBooks.map(book=>{const lastNote=[...notesOfBook(book)].sort((a,b)=>(b.created_at||"").localeCompare(a.created_at||""))[0];return <div key={book.id} className="shelf-book"><button className="shelf-book-main" onClick={()=>resumeBook(book)}>{book.cover?<img className="entry-cover-img" src={book.cover} alt="封面"/>:<span className="entry-cover" style={{background:palette[book.title.length%palette.length]}}>{book.title.slice(0,1)}</span>}<span className="shelf-book-info"><b>{book.title}</b><small>{book.author||"在读"} · 上次读 {fmtDay(book.lastReadAt)}</small>{lastNote&&<em>“{lastNote.note}”</em>}</span><i className="shelf-go">继续读</i></button><button className="shelf-finish" onClick={()=>{if(confirm(`《${book.title}》读完了吗？`))markFinished(book)}}>读完了</button></div>})}</div></>}{(finishedBooks.length>0||legacyBooks.length>0)&&<><h3 className="shelf-title">读过的书</h3><div className="shelf-list">{finishedBooks.map(book=>{const notes=notesOfBook(book);return <div key={book.id} className="shelf-book finished"><div className="shelf-book-head">{book.cover?<img className="entry-cover-img" src={book.cover} alt="封面"/>:<span className="entry-cover" style={{background:palette[book.title.length%palette.length]}}>{book.title.slice(0,1)}</span>}<span className="shelf-book-info"><b>{book.title}</b><small>{book.author||"一段属于你的阅读"} · {fmtDay(book.finishedAt||book.lastReadAt)} 读完</small></span></div>{notes.length>0&&<div className="shelf-notes">{notes.map(noteRow)}</div>}</div>})}{legacyBooks.map(group=><div key={group.title} className="shelf-book finished"><div className="shelf-book-head">{group.cover?<img className="entry-cover-img" src={group.cover} alt="封面"/>:<span className="entry-cover" style={{background:palette[group.title.length%palette.length]}}>{group.title.slice(0,1)}</span>}<span className="shelf-book-info"><b>{group.title}</b><small>{group.author||"一段属于你的阅读"}</small></span></div><div className="shelf-notes">{group.notes.map(noteRow)}</div></div>)}</div></>}<button className="primary-button" onClick={startBook}>带一本新书来　＋</button></section>}
    </div></>}
  </main>;
}
