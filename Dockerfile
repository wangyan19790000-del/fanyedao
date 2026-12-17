# ===== 翻页岛 / fanyedao — 仓库根目录 Dockerfile =====
# 适用：腾讯云部署时若「代码目录/构建上下文」指向仓库根目录，用本文件
# 它会进入 app-prototype 子目录构建 Next.js 全栈应用
FROM node:22-alpine

WORKDIR /app

# 把子项目源码复制到构建目录（.dockerignore 已排除无关文件）
COPY app-prototype/ ./

RUN npm ci

# NEXT_PUBLIC_* 会在 build 阶段内联进前端包，必须在构建时传入；
# 部署后在控制台补环境变量不会生效，只能重新构建。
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
