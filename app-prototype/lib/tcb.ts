// 浏览器端 CloudBase 客户端（@cloudbase/js-sdk）。
// 环境 ID 是公开值（不是密钥），可安全放前端。
// NEXT_PUBLIC_TCB_ENV_ID 只在 next build 时内联，云托管运行时环境变量改不了它，
// 所以这里写死一个兜底值：构建环境没注入变量时也能连上云端。
// 未配置时 initTcb/tcbApp 返回 null，页面降级到 localStorage。

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CloudbaseApp = any;

const FALLBACK_ENV_ID = "fanyedao-20261203-d9dko0293e4f85";
const ENV_ID = process.env.NEXT_PUBLIC_TCB_ENV_ID || FALLBACK_ENV_ID;

let _app: CloudbaseApp | null = null;

export const hasTcb = Boolean(ENV_ID);

// 异步初始化，供 useEffect 调用后挂到模块级缓存。
// 动态 import 避免 SSR 崩溃（sdk 访问 window/localStorage）。
export async function initTcb(): Promise<CloudbaseApp | null> {
  if (typeof window === "undefined") return null;
  if (_app) return _app;
  if (!ENV_ID) return null;
  const cloudbase = (await import("@cloudbase/js-sdk")).default ?? (await import("@cloudbase/js-sdk"));
  _app = cloudbase.init({ env: ENV_ID });
  return _app;
}

export type TcbUser = { uid: string; email: string; phone: string; name: string };

// 读取当前登录用户。用 v3 的 getUser()，而不是 getLoginState().user：
// 后者的 uid/email 来自本地缓存，v3 的 signInWithPassword 登录后不会写入缓存，读出来是空的。
// 未登录或出错返回 null。
export async function currentUser(): Promise<TcbUser | null> {
  const app = await initTcb();
  if (!app) return null;
  try {
    const { data, error } = await app.auth({ persistence: "local" }).getUser();
    const u = data?.user;
    if (error || !u?.id) return null;
    return {
      uid: String(u.id),
      email: u.email || "",
      phone: u.phone || "",
      name: u.user_metadata?.name || u.user_metadata?.nickName || "",
    };
  } catch {
    return null;
  }
}

// 获取已初始化的实例（initTcb 之后调用）。
export function tcbApp(): CloudbaseApp | null {
  return _app;
}
