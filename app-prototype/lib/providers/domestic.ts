import { BookProvider, normalizeCategory } from "../bookMeta";

// 国内 ISBN 源（中文童书命中率最高，作为首选）。
// ⚠️ 待接：你注册好接口拿到 key 后，填 ISBN_API_ENDPOINT / ISBN_API_KEY 两个环境变量，
// 并把下面 parse() 里的字段映射对准你所选接口的返回结构（极速数据/聚合数据等各不相同）。
// 未配置 key 时返回 null，整条链路自动回退到 google/openlibrary，不影响其它功能。
const endpoint = process.env.ISBN_API_ENDPOINT;
const apiKey = process.env.ISBN_API_KEY;

export const domestic: BookProvider = {
  name: "douban",
  async lookup(isbn) {
    if (!endpoint || !apiKey) return null; // 未配置 → 跳过本源
    try {
      const url = `${endpoint}?isbn=${isbn}&appcode=${apiKey}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return null;
      const data = await res.json();
      // TODO: 按所选接口的真实返回结构调整下面字段路径
      const r = data.result || data.data || data;
      if (!r?.title && !r?.bookname) return null;
      const title = r.title || r.bookname || "";
      return {
        isbn,
        title,
        author: r.author || r.authorname || "",
        coverUrl: r.cover || r.img || r.photoUrl || "",
        summary: r.summary || r.description || "",
        category: normalizeCategory(r.class || r.category || "", title),
        metaSource: "douban",
      };
    } catch {
      return null;
    }
  },
};
