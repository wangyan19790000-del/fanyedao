import { NextRequest, NextResponse } from "next/server";
import { BookMeta, normalizeIsbn, placeholderMeta } from "@/lib/bookMeta";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { domestic } from "@/lib/providers/domestic";
import { googleBooks } from "@/lib/providers/googleBooks";
import { openLibrary } from "@/lib/providers/openLibrary";

// 回退顺序：国内源(中文命中率最高) → Google(外版童书) → OpenLibrary(兜底)。
const PROVIDERS = [domestic, googleBooks, openLibrary];

// GET /api/book/:isbn → 统一 BookMeta。查不到返回 placeholder(200)，让前端降级为手输。
export async function GET(_req: NextRequest, ctx: { params: Promise<{ isbn: string }> }) {
  const { isbn: raw } = await ctx.params;
  const isbn = normalizeIsbn(raw);
  if (!isbn) return NextResponse.json({ error: "ISBN 格式非法" }, { status: 400 });

  // 1) 查缓存（命中直接返回，省第三方额度）
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("book_meta").select("*").eq("isbn", isbn).maybeSingle();
    if (data) return NextResponse.json(toMeta(data), { headers: { "x-cache": "hit" } });
  }

  // 2) 依次回退各数据源，第一个命中即用
  let meta: BookMeta | null = null;
  for (const p of PROVIDERS) {
    meta = await p.lookup(isbn);
    if (meta) break;
  }

  // 3) 全部未命中 → 占位（不写缓存，留待真实数据回填）
  if (!meta) return NextResponse.json(placeholderMeta(isbn), { headers: { "x-cache": "miss" } });

  // 4) 命中真实源 → 写缓存（仅在配了 service key 时）
  if (supabaseAdmin) {
    await supabaseAdmin.from("book_meta").upsert({
      isbn: meta.isbn, title: meta.title, author: meta.author, cover_url: meta.coverUrl,
      summary: meta.summary, category: meta.category, meta_source: meta.metaSource,
      cached_at: new Date().toISOString(),
    });
  }
  return NextResponse.json(meta, { headers: { "x-cache": "store" } });
}

// 缓存行(snake_case) → 内部契约(camelCase)
function toMeta(r: Record<string, string>): BookMeta {
  return {
    isbn: r.isbn, title: r.title, author: r.author || "", coverUrl: r.cover_url || "",
    summary: r.summary || "", category: (r.category || "其他") as BookMeta["category"],
    metaSource: (r.meta_source || "manual") as BookMeta["metaSource"], cachedAt: r.cached_at,
  };
}
