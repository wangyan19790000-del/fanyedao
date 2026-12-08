import { NextRequest, NextResponse } from "next/server";
import { BookMeta, normalizeIsbn, placeholderMeta } from "@/lib/bookMeta";
import { tcbAdmin } from "@/lib/tcbAdmin";
import { domestic } from "@/lib/providers/domestic";
import { googleBooks } from "@/lib/providers/googleBooks";
import { openLibrary } from "@/lib/providers/openLibrary";

const PROVIDERS = [domestic, googleBooks, openLibrary];

export async function GET(_req: NextRequest, ctx: { params: Promise<{ isbn: string }> }) {
  const { isbn: raw } = await ctx.params;
  const isbn = normalizeIsbn(raw);
  if (!isbn) return NextResponse.json({ error: "ISBN 格式非法" }, { status: 400 });

  // 1) 查缓存
  if (tcbAdmin) {
    try {
      const db = tcbAdmin.database();
      const { data } = await db.collection("book_meta").where({ isbn }).limit(1).get();
      if (data?.length) return NextResponse.json(toMeta(data[0] as Record<string, string>), { headers: { "x-cache": "hit" } });
    } catch {}
  }

  // 2) 依次回退数据源
  let meta: BookMeta | null = null;
  for (const p of PROVIDERS) {
    meta = await p.lookup(isbn);
    if (meta) break;
  }

  if (!meta) return NextResponse.json(placeholderMeta(isbn), { headers: { "x-cache": "miss" } });

  // 3) 写缓存
  if (tcbAdmin) {
    try {
      await tcbAdmin.database().collection("book_meta").add({
        isbn: meta.isbn, title: meta.title, author: meta.author, cover_url: meta.coverUrl,
        summary: meta.summary, category: meta.category, meta_source: meta.metaSource,
        cached_at: new Date().toISOString(),
      });
    } catch {}
  }
  return NextResponse.json(meta, { headers: { "x-cache": "store" } });
}

function toMeta(r: Record<string, string>): BookMeta {
  return {
    isbn: r.isbn, title: r.title, author: r.author || "", coverUrl: r.cover_url || "",
    summary: r.summary || "", category: (r.category || "其他") as BookMeta["category"],
    metaSource: (r.meta_source || "manual") as BookMeta["metaSource"], cachedAt: r.cached_at,
  };
}
