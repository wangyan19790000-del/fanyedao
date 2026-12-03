import { createClient } from "@supabase/supabase-js";

// 服务端专用客户端：持 service_role key，绕过 RLS 写书目缓存。
// 绝不可在前端 import（key 是私密的）。仅 app/api/** 的 route handler 使用。
// 未配置 SUPABASE_SERVICE_ROLE_KEY 时导出 null，route 据此降级为「实时查、不缓存」。
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabaseAdmin =
  url && serviceKey
    ? createClient(url, serviceKey, { auth: { persistSession: false } })
    : null;
