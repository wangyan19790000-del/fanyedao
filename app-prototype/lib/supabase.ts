import { createClient } from "@supabase/supabase-js";

// 从环境变量读取（公开可用，不是密码）。
// 本地：app-prototype/.env.local；线上：Vercel 环境变量。
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// 未配置时导出 null，页面据此降级（仍可用 localStorage）。
export const supabase =
  url && anonKey ? createClient(url, anonKey) : null;

export const hasSupabase = Boolean(url && anonKey);
