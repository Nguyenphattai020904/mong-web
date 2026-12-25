// Chụp vài khung để xem bằng mắt: node kiem/xem.mjs <thư mục ra> tên=rộngxcao[:lệnh] …
// Lệnh: y1200 (cuộn tới), dau (chỉ màn đầu), ca (cả trang), t70 (tháo 70%), gan, qngang=100+tang=6, full, off, phang (không WebGL)
import { createRequire } from "node:module";
const { chromium } = createRequire("D:/TAI/de-web/mau-3d/package.json")("playwright-core");
const [out, ...viec] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const mot = async (v) => {
  const [, ten, w, h, lenh = ""] = v.match(/^(.+?)=(\d+)x(\d+):?(.*)$/);
  const L = lenh.split(",").filter(Boolean);
  const c = await b.newContext({ viewport: { width: +w, height: +h }, isMobile: +w < 700, hasTouch: +w < 700, deviceScaleFactor: +w < 700 ? 2 : 1 });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.log(ten, "LỖI", e.message.slice(0, 300)));
  const muc = L.find((l) => ["full", "some", "off"].includes(l));
  if (muc) await p.addInitScript((m) => localStorage.setItem("mong-chuyen-dong", m), muc);
  if (L.includes("phang")) await p.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null));
  await p.goto("http://localhost:4325/" + (L.find((l) => l.startsWith("q"))?.replace("q", "?").replaceAll("+", "&") ?? ""));
  if (!L.includes("phang") && muc !== "off") await p.waitForSelector("[data-song]", { timeout: 15000 }).catch(() => console.log(ten, "3D chưa lên"));
  await p.waitForTimeout(2600);
  const t = L.find((l) => /^t\d+$/.test(l));
  if (t) await p.locator("[data-thao]").evaluate((e, x) => ((e.value = x), e.dispatchEvent(new Event("input", { bubbles: true }))), t.slice(1));
  if (L.includes("gan")) await p.locator("[data-nut-gan]").click();
  const y = L.find((l) => /^y\d+$/.test(l));
  if (y || L.includes("ca")) await p.evaluate(async (y) => {
    for (let i = 0; i < document.body.scrollHeight; i += 600) scrollTo(0, i), await new Promise((r) => setTimeout(r, 60));
    scrollTo(0, y);
  }, +(y?.slice(1) ?? 0));
  await p.waitForTimeout(1600);
  await p.screenshot({ path: `${out}/${ten}.png`, fullPage: L.includes("ca") });
  await c.close();
};
const hang = [...viec];
await Promise.all([1, 2, 3].map(async () => { for (let v; (v = hang.shift()); ) await mot(v).catch((e) => console.log(v, e.message.slice(0, 300))); }));
await b.close();
