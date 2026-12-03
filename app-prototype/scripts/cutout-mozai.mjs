// 墨仔抠图：四边泛洪填充删除浅色背景，保留内部白色高光。
// 用法：node scripts/cutout-mozai.mjs <输入png> <输出png>
import sharp from "sharp";

const near = (r, g, b) => r > 225 && g > 225 && b > 225;

const [, , inFile, outFile] = process.argv;

const { data, info } = await sharp(inFile)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: W, height: H } = info;
const idx = (x, y) => (y * W + x) * 4;
const visited = new Uint8Array(W * H);
const stack = [];

// 从四条边所有背景色像素入栈
for (let x = 0; x < W; x++) {
  stack.push([x, 0]);
  stack.push([x, H - 1]);
}
for (let y = 0; y < H; y++) {
  stack.push([0, y]);
  stack.push([W - 1, y]);
}

while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= W || y >= H) continue;
  const p = y * W + x;
  if (visited[p]) continue;
  const i = idx(x, y);
  if (!near(data[i], data[i + 1], data[i + 2])) continue;
  visited[p] = 1;
  data[i + 3] = 0; // 设为透明
  stack.push([x + 1, y]);
  stack.push([x - 1, y]);
  stack.push([x, y + 1]);
  stack.push([x, y - 1]);
}

await sharp(data, { raw: { width: W, height: H, channels: 4 } })
  .png()
  .trim({ threshold: 10 })
  .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9 })
  .toFile(outFile);

console.log("done:", outFile);
