import { initTcb, tcbApp, hasTcb, currentUser } from "./tcb";

// 「书」和「笔记」分开存：entries 是孩子写下的每一句话，books 是一本书的在读/读完状态。
// 书在开始读的那一刻就落库，所以读到一半没写笔记、中途退出，它也会留在书架上等着接着读。
export type ReadingBook = {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  cover?: string;
  category?: string;
  status: "reading" | "finished";
  startedAt: string;
  lastReadAt: string;
  finishedAt?: string;
};

export type BookPatch = Partial<Pick<ReadingBook, "title" | "author" | "isbn" | "cover" | "category" | "status" | "lastReadAt" | "finishedAt">>;

const LS_KEY = "fanyedao.books.v1";

function readLocal(): ReadingBook[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as ReadingBook[]) : [];
  } catch {
    return [];
  }
}
function writeLocal(items: ReadingBook[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(items));
  } catch {}
}

async function cloudReady(): Promise<boolean> {
  if (!hasTcb) return false;
  await initTcb();
  return Boolean(await currentUser());
}

// 云端集合引用（app 已初始化后调用）
function col(name: string) {
  return tcbApp()!.database().collection(name);
}

// camelCase → 云端文档字段
function toDoc(patch: BookPatch): Record<string, unknown> {
  const doc: Record<string, unknown> = {};
  if (patch.title !== undefined) doc.title = patch.title;
  if (patch.author !== undefined) doc.author = patch.author;
  if (patch.isbn !== undefined) doc.isbn = patch.isbn;
  if (patch.cover !== undefined) doc.cover_url = patch.cover;
  if (patch.category !== undefined) doc.category = patch.category;
  if (patch.status !== undefined) doc.status = patch.status;
  if (patch.lastReadAt !== undefined) doc.last_read_at = patch.lastReadAt;
  if (patch.finishedAt !== undefined) doc.finished_at = patch.finishedAt;
  return doc;
}

function fromRow(r: Record<string, unknown>): ReadingBook {
  return {
    id: r._id as string,
    title: r.title as string,
    author: (r.author as string) ?? "",
    isbn: (r.isbn as string) ?? "",
    cover: (r.cover_url as string) ?? "",
    category: (r.category as string) ?? "",
    status: r.status === "finished" ? "finished" : "reading",
    startedAt: (r.started_at as string) ?? "",
    lastReadAt: (r.last_read_at as string) ?? "",
    finishedAt: (r.finished_at as string) || undefined,
  };
}

export async function listBooks(): Promise<ReadingBook[]> {
  if (!(await cloudReady())) return readLocal();
  try {
    const uid = (await currentUser())?.uid;
    if (!uid) return readLocal();
    const { data } = await col("books")
      .where({ user_id: uid })
      .orderBy("last_read_at", "desc")
      .limit(200)
      .get();
    return (data as Record<string, unknown>[]).map(fromRow);
  } catch {
    return readLocal();
  }
}

export async function addBook(input: { title: string; author: string; isbn?: string; coverUrl?: string; category?: string }): Promise<ReadingBook> {
  const now = new Date().toISOString();
  if (await cloudReady()) {
    try {
      const uid = (await currentUser())?.uid;
      if (uid) {
        const doc = {
          user_id: uid, title: input.title, author: input.author || "",
          isbn: input.isbn || "", cover_url: input.coverUrl || "", category: input.category || "",
          status: "reading", started_at: now, last_read_at: now, finished_at: "", created_at: now,
        };
        const { id } = await col("books").add(doc);
        return {
          id: id as string, title: input.title, author: input.author || "",
          isbn: input.isbn || "", cover: input.coverUrl || "", category: input.category || "",
          status: "reading", startedAt: now, lastReadAt: now,
        };
      }
    } catch {}
  }
  const book: ReadingBook = {
    id: crypto.randomUUID(), title: input.title, author: input.author || "",
    isbn: input.isbn || "", cover: input.coverUrl || "", category: input.category || "",
    status: "reading", startedAt: now, lastReadAt: now,
  };
  writeLocal([book, ...readLocal()]);
  return book;
}

export async function updateBook(id: string, patch: BookPatch): Promise<void> {
  if (await cloudReady()) {
    try {
      await col("books").doc(id).update(toDoc(patch));
      return;
    } catch {}
  }
  writeLocal(readLocal().map((b) => (b.id === id ? { ...b, ...patch } : b)));
}
