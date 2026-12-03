# ===== 翻页岛 / fanyedao — 仓库根目录 Dockerfile =====
# 适用：腾讯云部署时若「代码目录/构建上下文」指向仓库根目录，用本文件
# 它会进入 app-prototype 子目录构建 Next.js 全栈应用
FROM node:22-alpine

WORKDIR /app

# 把子项目源码复制到构建目录（.dockerignore 已排除无关文件）
COPY app-prototype/ ./

RUN npm ci

ARG NEXT_PUBLIC_SUPABASE_URL=""
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=""
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["npm", "start"]
