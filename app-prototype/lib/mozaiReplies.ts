// 墨仔「接住」孩子笔记时的回应文案库。
// 原则：永不判对错，只追问/共情/调侃/好奇，诱孩子愿意再翻回书里或下次再来。
// 维度：年龄档(low 1-2 / mid 3-4 / high 5-6) × 书的类别。不含原文、不设标准答案。

export type AgeBand = "low" | "mid" | "high";
export type BookCategory = "童话" | "科普" | "冒险" | "成长" | "其他";

type ReplyPool = Record<BookCategory | "通用", string[]>;

// 低年级 1-2：短句、口语、惊叹，像同龄小伙伴。
const LOW: ReplyPool = {
  童话: ["哇这个我也喜欢！你说它后来会不会又回来呀？", "嘻嘻，你一说我也想翻到那页了。"],
  科普: ["真的吗我都不知道！你在哪一页看到的呀？", "好厉害你记住啦！再翻翻还有没有更好玩的？"],
  冒险: ["好刺激！要是我肯定吓得躲起来，你呢？", "哇他好勇敢！你猜他接下来往哪边走？"],
  成长: ["嗯嗯我懂你这种感觉，你今天是不是也有点像他？", "你能这么想，好棒呀。"],
  其他: ["你一说我就想自己去读一读了。", "这个我没想到！你再多讲一点好不好？"],
  通用: ["我把这句话收到岛上啦，它亮晶晶的。", "你愿意告诉我我好开心，下次读到新的再来找我呀！"],
};

// 中年级 3-4：俏皮、带点调侃和追问。
const MID: ReplyPool = {
  童话: ["哈，你是第一个这么说它的人，我偷偷同意。换个做法它会怎样？", "这角度我没想到，那坏角色是真的坏吗？"],
  科普: ["等等这个真的假的？我有点想翻回去对一下了。", "你记这种细节也太强了，猜猜作者为什么偏写它？"],
  冒险: ["最紧张的地方你停下来写我，我都替你急！后来呢？", "换我早放弃了他居然没有，他哪来的胆子？"],
  成长: ["你这句话有点戳到我，你是不是也经历过类似的事？", "我没法说你对不对，但我记住你这么想过了。"],
  其他: ["你这么一说我对这本书好奇起来了，再透露一点？", "有意思，要让你改个结尾你改成什么？"],
  通用: ["收到！这句话我放到岛上最显眼的地方了。", "你愿意说我就愿意听，下次读到新的别忘了我。"],
};

// 高年级 5-6：更平等、有思辨，不幼稚。
const HIGH: ReplyPool = {
  童话: ["童话到你这个年纪再读，味道不一样了吧？你现在怎么看那个结局？", "这类故事总藏着没说出口的东西，你读出来的是什么？"],
  科普: ["这个点我也存疑，你会想自己再去查证一下吗？", "你注意到了别人常忽略的地方，它让你联想到别的事了吗？"],
  冒险: ["比起情节我更好奇你为什么偏偏记住这里。", "如果换一个选择，你觉得故事会不会完全不一样？"],
  成长: ["你这句话像是在说你自己，我可能猜错，但我记住了。", "这种心情不太好讲出来，你愿意写，挺好。"],
  其他: ["你这么读一本书，比很多大人都认真，再说说？", "我说不上对错，但你这个想法值得多想一会儿。"],
  通用: ["收到，这句我原样放到岛上了，不改你一个字。", "你愿意留下想法，这座岛才算真的是你的。"],
};

const POOLS: Record<AgeBand, ReplyPool> = { low: LOW, mid: MID, high: HIGH };

// 按年龄档+类别取一条墨仔回应；类别缺失时回退到该年龄档「通用」池。
export function pickMozaiReply(
  age: AgeBand,
  category: BookCategory | string
): string {
  const pool = POOLS[age] ?? MID;
  const key = (category in pool ? category : "通用") as BookCategory | "通用";
  const list = pool[key] ?? pool["通用"];
  return list[Math.floor(Math.random() * list.length)];
}

// 接住的完整回应 = 轻量引用孩子那句话里的一个词（显得真读了）+ 按年龄档/类别的追问。
// 引用是「挑一个词来好奇」而非整句复读；挑不到词时退回纯追问，不硬凑。
// 各年龄档的引用句式略有差别，避免千篇一律。
const QUOTE_TEMPLATES: Record<AgeBand, (w: string) => string> = {
  low: (w) => `你说「${w}」，我也好喜欢这个！`,
  mid: (w) => `你提到「${w}」，我偷偷记下了——`,
  high: (w) => `你说的「${w}」有点意思，`,
};
export function buildCatchReply(
  age: AgeBand,
  category: BookCategory | string,
  note: string
): string {
  const ask = pickMozaiReply(age, category);
  const word = pickQuotedWord(note || "");
  if (!word) return ask;
  return QUOTE_TEMPLATES[age](word) + ask;
}

// ── 开放提示（note 步骤的话题）：按书的类别出题，不设标准答案、不含原文。
// 目的是把「写一句话」从空白框变成有方向的小邀请。每类给若干条，随机 + 兜底通用。
const PROMPTS: Record<BookCategory | "通用", string[]> = {
  童话: ["这个故事里，你最想变成谁？", "如果结局让你改一句，你会怎么改？", "哪个地方让你偷偷笑了或有点难过？"],
  科普: ["读到哪件事让你「啊？真的假的」？", "有没有一个你本来不知道、现在想告诉别人的事？", "哪一页让你还想再多查一查？"],
  冒险: ["最紧张的是哪一段？你当时屏住呼吸了吗？", "换成是你，你敢做出一样的选择吗？", "你最想和故事里谁一起去冒险？"],
  成长: ["有没有哪句话，像在说你自己？", "读的时候，你想起了谁或哪件事？", "哪个瞬间让你觉得「我好像也这样」？"],
  其他: ["读到哪里，最想停下来和我聊聊？", "这本书里，谁让你印象最深？", "有没有一句话，让你想了想？"],
  通用: ["读到哪里，最想和我聊聊？", "这本书里，哪个地方让你停了一下？", "如果讲给朋友听，你会先说哪段？"],
};

// 取某类别的开放提示列表；类别缺失回退「通用」。供 note 步骤展示为话题 chip。
export function getPrompts(category: BookCategory | string): string[] {
  const key = (category in PROMPTS ? category : "通用") as BookCategory | "通用";
  return PROMPTS[key] ?? PROMPTS["通用"];
}

// ── 接住时的「轻量引用」：从孩子那句话里挑一个有分量的词，让墨仔显得真的读了。
// 原则：挑一个词来好奇，不整句复读（复读像客服、很假）；宁可挑不到退回纯追问，也不挑口水词。
// 局限：纯规则切不出中文句里的名词（如「主角/小猪」需分词库），只做标点级切分 + 口水词过滤，
// 所以命中率有限、引用是偶发惊喜。真正「懂那句话」留给阶段2接 AI（design.md §2 已如此规划）。
// 情绪/口水/程度词：挑到这些引用起来反而假，一律挡掉。
const BANNED_WORDS = new Set([
  "好感动","感动","好看","好玩","无聊","一般","还行","不错","很好","喜欢","讨厌","觉得","知道",
  "想知道","我想知道","有点","其实","真的","好棒","厉害","可怕","开心","难过","搞笑","有趣","好笑",
]);
export function pickQuotedWord(note: string): string {
  // 只认孩子自己用书名号/引号圈起来的内容——这是唯一高置信信号（他主动强调的）。
  // 标点切片那条路试过，产出的多是口水词或整句，引用起来反而假，故不做；挑不到就退回纯追问。
  const quoted = note.match(/[《「“"'][^》」”"']{1,8}[》」”"']/)?.[0];
  if (!quoted) return "";
  const inner = quoted.replace(/[《「“"'》」”]/g, "").trim();
  return BANNED_WORDS.has(inner) ? "" : inner;
}

// ── 陪读结束时墨仔按时长说的一句话。精确分钟数另存记录喂报告，这里只负责「包成陪伴」。
// 原则：不考核、不催「下次要更久」，很短也肯定；很长则提醒护眼（关心而非炫耀数字）。
export function readTimeRemark(minutes: number): string {
  if (minutes < 5) {
    const pool = ["这次是小小一口，也很好呀，想多读一会儿随时叫我。", "短短一会儿也是陪了它，我都记下了。"];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (minutes <= 30) {
    const pool = [`${minutes} 分钟，你陪了这本书好久，我都看入迷了。`, `读了 ${minutes} 分钟呢，这段时间安安静静的，真好。`];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return `哇你读了好久好久（${minutes} 分钟），眼睛记得歇一歇哦。`;
}

// 手动填书没有类别字段，按书名关键词做一个粗略归类，取不到就「其他」。
const CATEGORY_HINTS: [BookCategory, string[]][] = [
  ["科普", ["科学", "为什么", "百科", "宇宙", "动物", "植物", "昆虫", "恐龙", "身体", "地球"]],
  ["冒险", ["历险", "冒险", "探险", "寻宝", "岛", "海", "大战", "逃"]],
  ["成长", ["成长", "日记", "长大", "朋友", "同学", "妈妈", "爸爸", "心"]],
];
export function guessCategory(title: string): BookCategory {
  for (const [cat, keys] of CATEGORY_HINTS) {
    if (keys.some((k) => title.includes(k))) return cat;
  }
  return "童话";
}
