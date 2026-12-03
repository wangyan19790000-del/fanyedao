# 翻页岛 · 阶段0 视觉原型

纯前端 H5（Next.js + Tailwind v4），无后端、无持久化，用于验证「气质对不对、孩子想不想多看一眼」。

## 运行

    npm install
    npm run dev

打开 http://localhost:3000

## 流程

首屏（拂晓海岛场景：天空/晨光/海面 + 岛屿群 + 墨仔）
→ 扫一本书 → 确认书 → 一句话笔记（可拍照占位）
→ 墨仔接住并给轻选项 → 可晒成长卡片 → 回首屏。

所有数据写死在 `lib/mockData.ts`。墨仔会呼吸、眨眼、说话（纯 CSS 动画，
尊重 prefers-reduced-motion）。

## 设计体系

- 配色：墨蓝文字 / 天空渐变 / 海水青 / 暖沙橙岛屿 / 晨光黄，均为 globals.css 的 CSS 变量。
- 字体：Noto Sans SC 圆润治愈体。
- 墨仔：`components/MozaiFace.tsx`，SVG 几何拼的占位形象（大眼高光/腮红/握笔）。
- 视觉宪法：无连续天数/排行榜/徽章/进度条/裸露计数/催促文案。

## 已知待办（阶段1及之后）

- 接后端：ISBN 元数据接口、拍照上传、墨仔模板文案（低/中/高 3 档）、真实岛屿累积。
- 「保存卡片」目前是占位 alert，阶段1生成真实图片。
- 墨仔/小岛美术：当前为 SVG 占位，后续用 AI 生图或插画师产出精致形象替换，接口不变。
- 需你出面：免费 ISBN 接口注册、Supabase/Vercel 账号、墨仔形象定稿。

见 `../docs/superpowers/specs/` 与 `../docs/superpowers/plans/`。
