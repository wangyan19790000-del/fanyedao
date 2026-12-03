import { NextRequest, NextResponse } from "next/server";
import { callMozaiAI } from "@/lib/mozaiAI";
import { buildCatchReply, type AgeBand } from "@/lib/mozaiReplies";

// POST /api/mozai → 墨仔「接住」回应。先试 DeepSeek，任何失败退回本地模板，保证永远有话说。
export async function POST(req: NextRequest) {
  let body: { note?: string; title?: string; category?: string; ageBand?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }
  const note = (body.note || "").toString().slice(0, 500);
  const title = (body.title || "").toString().slice(0, 100);
  const category = (body.category || "").toString();
  const age = (["low", "mid", "high"].includes(body.ageBand || "") ? body.ageBand : "mid") as AgeBand;

  if (!note.trim()) return NextResponse.json({ error: "没有内容" }, { status: 400 });

  const ai = await callMozaiAI({ age, category, title, note });
  if (ai) return NextResponse.json({ reply: ai, source: "ai" });
  // AI 不可用 → 模板兜底
  return NextResponse.json({ reply: buildCatchReply(age, category, note), source: "template" });
}
