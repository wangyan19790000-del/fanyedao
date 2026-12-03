FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV NEXT_PUBLIC_SUPABASE_URL=https://你的项目.supabase.co
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anonkey
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
