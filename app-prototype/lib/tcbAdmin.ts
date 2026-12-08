// 服务端书目缓存（@cloudbase/node-sdk 仅限云函数环境，外部 Next.js 进程不支持）。
// 目前 0 用户阶段：缓存为空，每次直接查三方 API，不影响功能，仅多一次网络请求。
// 有实际流量后再接入：可用 CloudBase HTTP REST API 或迁到云函数网关。
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const tcbAdmin: { database(): any } | null = null;
