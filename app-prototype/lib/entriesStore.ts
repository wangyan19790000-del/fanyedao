import { initTcb, tcbApp, hasTcb, currentUser } from "./tcb";

export type Entry = {
  id: string;
  title: string;
  author: string;
  note: string;
  photo?: string;
  category?: string;
  isbn?: string;
  cover?: string;
  readMinutes?: number;
  bookId?: string;
  date: string;
  created_at?: string;
};

const LS_KEY = "fanyedao.entries.v1";

function readLocal(): Entry[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}
function writeLocal(items: Entry[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(items));
  } catch {}
}

async function cloudReady(): Promise<boolean> {
  if (!hasTcb) return false;
  await initTcb();
  return Boolean(await currentUser());
}

function formatDate(ts: number | string | undefined): string {
  const d = ts ? new Date(ts) : new Date();
  return d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" });
}

// 云端集合引用（app 已初始化后调用）
function col(name: string) {
  return tcbApp()!.database().collection(name);
}

export async function listEntries(): Promise<Entry[]> {
  if (!(await cloudReady())) return readLocal();
  try {
    const uid = (await currentUser())?.uid;
    if (!uid) return readLocal();
    const { data } = await col("entries")
      .where({ user_id: uid })
      .orderBy("created_at", "desc")
      .limit(200)
      .get();
    return (data as Record<string, unknown>[]).map((r) => ({
      id: r._id as string,
      title: r.title as string,
      author: (r.author as string) ?? "",
      note: r.note as string,
      photo: (r.photo_url as string) || "",
      category: (r.category as string) ?? "",
      isbn: (r.isbn as string) ?? "",
      cover: (r.cover_url as string) ?? "",
      readMinutes: (r.read_minutes as number) ?? 0,
      bookId: (r.book_id as string) ?? "",
      date: formatDate(r.created_at as string),
      created_at: r.created_at as string,
    }));
  } catch {
    return readLocal();
  }
}

export async function addEntry(
  input: { title: string; author: string; note: string; category: string; ageBand: string; isbn?: string; coverUrl?: string; readMinutes?: number; bookId?: string },
  photoDataUrl?: string
): Promise<Entry> {
  if (await cloudReady()) {
    try {
      const uid = (await currentUser())?.uid;
      if (uid) {
        let photo_url = "";
        if (photoDataUrl) photo_url = await uploadPhoto(uid, photoDataUrl);
        const now = new Date().toISOString();
        const doc = {
          user_id: uid, title: input.title, author: input.author, note: input.note,
          category: input.category, age_band: input.ageBand, photo_url,
          isbn: input.isbn || "", cover_url: input.coverUrl || "",
          read_minutes: input.readMinutes || 0, book_id: input.bookId || "", created_at: now,
        };
        const { id } = await col("entries").add(doc);
        return {
          id: id as string, title: input.title, author: input.author, note: input.note,
          photo: photo_url, category: input.category, isbn: input.isbn || "",
          cover: input.coverUrl || "", readMinutes: input.readMinutes || 0,
          bookId: input.bookId || "",
          date: formatDate(now), created_at: now,
        };
      }
    } catch {}
  }
  const entry: Entry = {
    id: crypto.randomUUID(), title: input.title, author: input.author, note: input.note,
    photo: photoDataUrl || "", category: input.category, isbn: input.isbn || "",
    cover: input.coverUrl || "", readMinutes: input.readMinutes || 0,
    bookId: input.bookId || "",
    date: formatDate(undefined),
  };
  writeLocal([entry, ...readLocal()]);
  return entry;
}

export async function deleteEntry(id: string): Promise<void> {
  if (await cloudReady()) {
    try {
      await col("entries").doc(id).remove();
      return;
    } catch {}
  }
  writeLocal(readLocal().filter((e) => e.id !== id));
}

export async function uploadPhoto(uid: string, dataUrl: string): Promise<string> {
  const app = tcbApp();
  if (!app) return "";
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const ext = blob.type.includes("png") ? "png" : "jpg";
    const cloudPath = `photos/${uid}/${crypto.randomUUID()}.${ext}`;
    await app.uploadFile({ cloudPath, filePath: blob as unknown as string });
    const { fileList } = await app.getTempFileURL({ fileList: [cloudPath] });
    return fileList?.[0]?.tempFileURL ?? "";
  } catch {
    return "";
  }
}
