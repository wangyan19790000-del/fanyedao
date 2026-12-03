import { BookMeta, BookProvider, normalizeCategory } from "../bookMeta";

// Open Library：免费开源、无需 key。中文书覆盖很差，仅作最后兜底。
export const openLibrary: BookProvider = {
  name: "openlibrary",
  async lookup(isbn) {
    try {
      const res = await fetch(
        `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const b = data[`ISBN:${isbn}`];
      if (!b?.title) return null;
      const meta: BookMeta = {
        isbn,
        title: b.title,
        author: (b.authors || []).map((a: { name: string }) => a.name).join("、"),
        coverUrl: b.cover?.medium || b.cover?.large || "",
        summary: b.notes || b.subtitle || "",
        category: normalizeCategory(
          (b.subjects || []).map((s: { name: string }) => s.name).join(" "),
          b.title
        ),
        metaSource: "openlibrary",
      };
      return meta;
    } catch {
      return null;
    }
  },
};
