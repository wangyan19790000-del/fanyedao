// 浏览器端 CloudBase 客户端（@cloudbase/js-sdk）。
// 只读公开变量 NEXT_PUBLIC_TCB_ENV_ID，安全可前端用。
// 未配置时 initTcb/tcbApp 返回 null，页面降级到 localStorage。

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CloudbaseApp = any;

let _app: CloudbaseApp | null = null;

export const hasTcb = Boolean(process.env.NEXT_PUBLIC_TCB_ENV_ID);

// 异步初始化，供 useEffect 调用后挂到模块级缓存。
// 动态 import 避免 SSR 崩溃（sdk 访问 window/localStorage）。
export async function initTcb(): Promise<CloudbaseApp | null> {
  if (typeof window === "undefined") return null;
  if (_app) return _app;
  const envId = process.env.NEXT_PUBLIC_TCB_ENV_ID;
  if (!envId) return null;
  const cloudbase = (await import("@cloudbase/js-sdk")).default ?? (await import("@cloudbase/js-sdk"));
  _app = cloudbase.init({ env: envId });
  return _app;
}

// 获取已初始化的实例（initTcb 之后调用）。
export function tcbApp(): CloudbaseApp | null {
  return _app;
}
