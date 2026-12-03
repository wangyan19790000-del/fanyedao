// 书目元数据的统一内部契约。所有数据源(provider)都适配到这个形状。
// design.md §5：输入 ISBN → 返回 书名/作者/封面/简介/分类；查不到降级为占位，流程不中断。
import { guessCategory, type BookCategory } from "./mozaiReplies";

export interface BookMeta {
  isbn: string;
  title: string;
  author: string;
  coverUrl: string;
  summary: string;
  category: BookCategory;
  metaSource: "douban" | "google" | "openlibrary" | "manual" | "placeholder";
  cachedAt?: string;
}

// 每个数据源实现这个接口：命中返回 BookMeta，未命中/报错一律返回 null，由上层按顺序回退。
export interface BookProvider {
  name: string;
  lookup(isbn: string): Promise<BookMeta | null>;
}

// ISBN-10 或 ISBN-13（去掉连字符/空格后校验）。不校验校验位，只拦明显非法输入。
export function normalizeIsbn(raw: string): string | null {
  const s = (raw || "").replace(/[-\s]/g, "");
  return /^(97[89]\d{10}|\d{9}[\dXx])$/.test(s) ? s.toUpperCase() : null;
}

// 第三方分类字符串五花八门，归一到我们的 5 类；拿不到就按书名猜。
export function normalizeCategory(raw: string, title: string): BookCategory {
  const t = raw || "";
  if (/童话|绘本|故事/.test(t)) return "童话";
  if (/科普|科学|百科|自然/.test(t)) return "科普";
  if (/冒险|探险/.test(t)) return "冒险";
  if (/成长|励志/.test(t)) return "成长";
  return guessCategory(title);
}

// 所有源都查不到时的降级占位：只给书名/作者/分类，封面简介留空，流程继续。
export function placeholderMeta(isbn: string, title = "", author = ""): BookMeta {
  return {
    isbn, title, author, coverUrl: "", summary: "",
    category: guessCategory(title), metaSource: "placeholder",
  };
}
