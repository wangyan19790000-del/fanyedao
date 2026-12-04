import { supabase, hasSupabase } from "./supabase";

export type Entry = {
  id: string;
  title: string;
  author: string;
  note: string;
  photo?: string; // 本地回退时存 dataURL；云端存 photo_url
  category?: string;
  isbn?: string;
  cover?: string; // 书籍封面 URL（来自 ISBN 查询）
  readMinutes?: number; // 陪读计时时长（分钟），0/缺省=未计时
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

// 当前是否「已登录且云端可用」——决定走云还是走本地。
async function cloudReady(): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

// placeholder-OPS

// 读取记录列表（云端优先，回退本地）。
export async function listEntries(): Promise<Entry[]> {
  if (await cloudReady()) {
    const { data, error } = await supabase!
      .from("entries")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        title: r.title,
        author: r.author ?? "",
        note: r.note,
        photo: r.photo_url || "",
        category: r.category ?? "",
        date: new Date(r.created_at).toLocaleDateString("zh-CN", { month: "long", day: "numeric" }),
        created_at: r.created_at,
      }));
    }
  }
  return readLocal();
}

// 新增一条记录；photoDataUrl 为拍照得到的 dataURL（可空）。
export async function addEntry(
  input: { title: string; author: string; note: string; category: string; ageBand: string; isbn?: string; coverUrl?: string; readMinutes?: number },
  photoDataUrl?: string
): Promise<Entry> {
  if (await cloudReady()) {
    const { data: u } = await supabase!.auth.getUser();
    const uid = u.user!.id;
    let photo_url = "";
    if (photoDataUrl) photo_url = await uploadPhoto(uid, photoDataUrl);
    const { data, error } = await supabase!
      .from("entries")
      .insert({ user_id: uid, title: input.title, author: input.author, note: input.note, category: input.category, age_band: input.ageBand, photo_url, isbn: input.isbn || "", cover_url: input.coverUrl || "", read_minutes: input.readMinutes || 0 })
      .select()
      .single();
    if (!error && data) {
      return { id: data.id, title: data.title, author: data.author ?? "", note: data.note, photo: data.photo_url || "", category: data.category ?? "", isbn: data.isbn ?? "", cover: data.cover_url ?? "", readMinutes: data.read_minutes ?? 0, date: new Date(data.created_at).toLocaleDateString("zh-CN", { month: "long", day: "numeric" }), created_at: data.created_at };
    }
  }
  // 本地回退
  const entry: Entry = { id: crypto.randomUUID(), title: input.title, author: input.author, note: input.note, photo: photoDataUrl || "", category: input.category, isbn: input.isbn || "", cover: input.coverUrl || "", readMinutes: input.readMinutes || 0, date: new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric" }) };
  writeLocal([entry, ...readLocal()]);
  return entry;
}

// 删除一条记录（云端删除对应行与照片；本地回退删 localStorage）。
export async function deleteEntry(id: string): Promise<void> {
  if (await cloudReady()) {
    await supabase!.from("entries").delete().eq("id", id);
    return;
  }
  writeLocal(readLocal().filter((e) => e.id !== id));
}

// 上传照片到私有桶 photos/<uid>/<随机>.jpg，返回可访问的签名 URL。
export async function uploadPhoto(uid: string, dataUrl: string): Promise<string> {
  if (!supabase) return "";
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${uid}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("photos").upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: false });
  if (error) return "";
  const { data } = await supabase.storage.from("photos").createSignedUrl(path, 60 * 60 * 24 * 365);
  return data?.signedUrl ?? "";
}
