// SVG logoları PNG'ye çevirir (JSON-LD, e-posta, paylaşım görseli, apple-icon). Playwright gerekir:
//   node frontend/scripts/render_logo_png.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = [
  ["public/brand/logo-on-dark.svg", "public/brand/logo-on-dark.png", 1200, 341, "#050e20", 0],
  ["public/brand/logo-on-light.svg", "public/brand/logo-on-light.png", 1200, 341, "#ffffff", 0],
  ["public/brand/mark-on-dark.svg", "public/brand/mark-512.png", 512, 512, "#050e20", 96],
  ["src/app/icon.svg", "src/app/apple-icon.png", 180, 180, "#050e20", 0],
];
const browser = await chromium.launch();
for (const [src, out, w, h, bg, pad] of jobs) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const svg = readFileSync(path.join(root, src), "utf8");
  await page.setContent(
    `<body style="margin:0;background:${bg};display:flex;align-items:center;justify-content:center;width:${w}px;height:${h}px"><div style="width:${w - 2 * pad}px;height:${h - 2 * pad}px;display:flex">${svg.replace("<svg ", '<svg style="width:100%;height:100%" ')}</div></body>`,
  );
  await page.screenshot({ path: path.join(root, out) });
  await page.close();
  console.log(out);
}
await browser.close();
