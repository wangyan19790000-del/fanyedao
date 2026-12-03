import { BookMeta, BookProvider, normalizeCategory } from "../bookMeta";

// Google Books：完全免费、无需 key（匿名有配额）。
// 注意必须用 q=isbn: 前缀，否则纯数字常返回空。中文书覆盖较差，作外版童书兜底。
export const googleBooks: BookProvider = {
  name: "google",
  async lookup(isbn) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const v = data.items?.[0]?.volumeInfo;
      if (!v?.title) return null;
      const meta: BookMeta = {
        isbn,
        title: v.title,
        author: (v.authors || []).join("、"),
        coverUrl: (v.imageLinks?.thumbnail || "").replace("http:", "https:"),
        summary: v.description || "",
        category: normalizeCategory((v.categories || []).join(" "), v.title),
        metaSource: "google",
      };
      return meta;
    } catch {
      return null;
    }
  },
};
