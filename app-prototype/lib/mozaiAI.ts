import type { AgeBand, BookCategory } from "./mozaiReplies";

// 墨仔「接住」的 AI 实现：调 DeepSeek（中文强、便宜，OpenAI 兼容接口）。
// 仅服务端使用——key 绝不进前端。任何失败返回 null，由 route 退回模板文案。

const ENDPOINT = process.env.DEEPSEEK_ENDPOINT || "https://api.deepseek.com/chat/completions";
const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

const AGE_TONE: Record<AgeBand, string> = {
  low: "面对的是一二年级的小朋友：用最短最口语的句子，可以惊叹，像同桌小伙伴。",
  mid: "面对的是三四年级的孩子：可以俏皮、带一点调侃和追问。",
  high: "面对的是五六年级的孩子：更平等、能聊一点想法，别幼稚化。",
};

function systemPrompt(age: AgeBand): string {
  return [
    "你是「墨仔」，翻页岛里一只住在孩子阅读小岛上的墨点小生物：圆乎乎一团墨，俏皮、偶尔毒舌、但真心关心这个孩子，像一个偷看过他正在读的书、爱吐槽又温柔的小伙伴。",
    "孩子读完一本书、写下一句话交给你。你要「接住」这句话：追问、共情、调侃或表达好奇，让他愿意多聊一句、或更想翻回书里。",
    "铁律（违反任意一条都算失败）：",
    "1. 永远不判断对错、不纠正、不说教、不打分，也不要「你真棒/你真乖」这类评价式表扬。",
    "2. 不剧透情节、不替他总结书、不引用或编造书里的原文。",
    "3. 顺着他那句话的真实情绪走——他震惊你就跟着惊讶，他难过你就轻轻接住，他吐槽你就一起吐槽；绝不用「我也喜欢」去回应一句明显不是喜欢的话。",
    "4. 只说一到两句话，像一张会回应的明信片，口语、自然，别像客服或老师。",
    "5. 可以反问一个开放的小问题，但不是必须。用中文，最多一个表情符号或干脆不用。",
    `语气档位：${AGE_TONE[age]}`,
  ].join("\n");
}

export async function callMozaiAI(params: {
  age: AgeBand;
  category: BookCategory | string;
  title: string;
  note: string;
}): Promise<string | null> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return null; // 未配 key → 退回模板
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.9,
        max_tokens: 120,
        messages: [
          { role: "system", content: systemPrompt(params.age) },
          {
            role: "user",
            content: `书名：《${params.title}》（分类大致是${params.category || "其他"}）\n孩子写的一句话：${params.note}`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    return reply || null;
  } catch {
    return null;
  }
}
