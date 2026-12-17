# ===== 翻页岛 / fanyedao — Next.js 16 全栈应用容器镜像 =====
# 适用：腾讯云（CloudBase / 云托管 / TKE）等基于 Dockerfile 的部署
# 说明：项目含 API Route（/api/book/[isbn]、/api/mozai），需 Node 运行时，不能用纯静态托管
FROM node:22-alpine

WORKDIR /app

# 依赖层：利用 Docker 缓存，package 文件不变时跳过 npm ci
COPY package.json package-lock.json ./
RUN npm ci

# 源码层
COPY . .

# 构建时注入公开变量（Next.js 会在 build 阶段把 NEXT_PUBLIC_* 内联进前端包）
# 值在这里留空是安全的：应用内置降级逻辑（hasSupabase=false 时走本地数据）
# 正式环境请在云端控制台配置同名环境变量后重新构建，或用 --build-arg 传入
ARG NEXT_PUBLIC_TCB_ENV_ID=""
ARG NEXT_PUBLIC_WECHAT_APPID=""
ARG NEXT_PUBLIC_SUPABASE_URL=""
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=""
ENV NEXT_PUBLIC_TCB_ENV_ID=$NEXT_PUBLIC_TCB_ENV_ID
ENV NEXT_PUBLIC_WECHAT_APPID=$NEXT_PUBLIC_WECHAT_APPID
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["npm", "start"]
