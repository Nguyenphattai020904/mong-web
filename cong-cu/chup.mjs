// Chụp hình tĩnh của trang từ chính bộ vẽ 3D: node cong-cu/chup.mjs [tên…]
// Cần máy chủ thử đang chạy ở cổng 4325 và Chrome. Tên: tinh, buoc, van, mau, chia-se. Bỏ trống là chụp hết.
import fs from "node:fs";
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire("D:/TAI/de-web/mau-3d/package.json")("playwright-core");
const chon = process.argv.slice(2);
const can = (ten) => !chon.length || chon.includes(ten);
const ra = new URL("../src/anh/", import.meta.url).pathname.slice(1);
fs.mkdirSync(ra, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("LỖI", e.message));
// Trang trắng tự dựng: không có mã nạp lại của Astro, nên ghi hình xuống đĩa không làm đứt cảnh đang vẽ.
await page.route("**/trang-ve", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8>" }));
await page.goto("http://localhost:4325/trang-ve");

/** Vẽ một cảnh trong trang, trả về PNG có nền trong. */
const ve = async (viec) => {
  const url = await page.evaluate(async (v) => {
    const { taoCanh } = await import("/src/ke3d/canh.js");
    const { khung, khungGan, datKhung } = await import("/src/ke3d/khung.js");
    const { SAU } = await import("/src/ke.mjs");
    const s = taoCanh(document.createElement("canvas"), { giu: true });
    s.co(v.w, v.h, 1);
    const kieu = {
      ke() {
        s.dung(v.ke);
        s.thao(v.t ?? 0);
        const k = khung(v.ke, 0);
        const [x0, x1] = [k.x - v.rong / 2, k.x + v.rong / 2];
        const y0 = k.y - v.ha;
        s.nhin(k.mat, [x0, y0, x1, y0 + (v.rong * v.h) / v.w], k.vung);
      },
      buoc() {
        s.dung(v.ke);
        s.thao(v.t);
        const k = khungGan(v.ke, 0.5);
        const kk = datKhung({ ...k, x: k.x + v.dx, w: v.rong, h: (v.rong * v.h) / v.w, y: k.y + v.dy }, { x: 0, y: 0, w: v.w, h: v.h }, v.w, v.h);
        s.nhin(k.mat, kk.cua, { tam: k.vung.tam, R: 74 });
      },
      van() {
        // một tấm mặt kệ nằm trên bàn, đầu mộng quay về bên phải
        const t = 3, W = 70, zc = SAU / 2 - 3.5;
        const m = { loai: "mat", tang: v.so, so: "x", go: [[-W - 90, 0, -14.4, W, t, 14.4], ...[1, -1].map((z) => [W, 0, zc * z - 1.8, W + 7.7, t, zc * z + 1.8])], khoet: [1, -1].map((z) => [W + 3, -1, zc * z - 0.5, W + 4.5, t + 1, zc * z + 0.5]) };
        s.dung({ ngang: 160, tang: 2 }, [m]);
        s.khongTuong();
        s.thao(0);
        const x1 = W + 7.7 + v.phai;
        s.nhin([W + v.mx, v.my, 15 + 150], [x1 - v.rong, v.y0, x1, v.y0 + (v.rong * v.h) / v.w], { tam: [x1 - v.rong / 2, 0, 0], R: v.rong / 2 + 24 });
      },
    };
    kieu[v.kieu]();
    s.go(v.go);
    await s.dich();
    for (let i = 0; i < 16; i++) s.ve(16);
    const u = s.r.domElement.toDataURL("image/png");
    s.bo();
    return u;
  }, viec);
  return Buffer.from(url.split(",")[1], "base64");
};
const luu = async (png, ten, rong, chat = 82) => {
  await sharp(png).resize({ width: rong }).webp({ quality: chat, alphaQuality: 80, effort: 6, smartSubsample: true }).toFile(ra + ten);
  console.log(ten, Math.round(fs.statSync(ra + ten).size / 1024) + " KB");
};
const GOC = { ngang: 80, tang: 4 };

if (can("tinh")) {
  const png = await ve({ kieu: "ke", ke: GOC, go: "cao-su", w: 2000, h: 1700, rong: 240, ha: 19 });
  for (const n of [700, 1100, 1600]) await luu(png, `ke-${n}.webp`, n);
}
if (can("buoc")) for (const [i, [t, rong, dx, dy]] of [[0.93, 50, 15, 7], [0.72, 42, 14, 5], [0.44, 46, -5, 7], [0.105, 40, -11, 9]].entries()) await luu(await ve({ kieu: "buoc", ke: GOC, go: "xoan-dao", t, w: 1600, h: 1360, rong, dx, dy }), `buoc-${i + 1}.webp`, 960);
for (const [so, go] of ["cao-su", "dua-lao", "xoan-dao", "oc-cho"].entries()) {
  if (can("van")) await luu(await ve({ kieu: "van", go, so: so + 1, w: 2400, h: 620, rong: 105, phai: 8, mx: 40, my: 95, y0: -6 }), `van-${go}.webp`, 1400, 78);
  if (can("mau")) await luu(await ve({ kieu: "van", go, so: so + 1, w: 600, h: 600, rong: 13, phai: 0.6, mx: 60, my: 75, y0: -2.2 }), `mau-${go}.webp`, 176, 84);
}
if (can("chia-se")) {
  // 1200 x 630 cho Zalo và Facebook: cùng bức tường, kệ đang tháo dở
  const K = 4.05;
  const png = await ve({ kieu: "ke", ke: GOC, go: "cao-su", t: 0.42, w: 2160, h: 1530, rong: 240, ha: 19 });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/phong.css?direct"><style>
    body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#a5cdc2;color:#13211f}
    i{position:absolute;left:0;right:0;bottom:0}
    .c{top:${630 - 101.8 * K}px;background:#6ea69a;border-top:4px solid #4d8579}
    .s{top:${630 - 36.6 * K}px;background:linear-gradient(#bcc7c2,#c9d2ce);border-top:6px solid #8fa39d}
    img{position:absolute;width:${240 * K}px;left:${850 - 120 * K}px;bottom:${-19 * K}px}
    b{position:absolute;left:60px;top:0;padding:28px 28px 30px;background:#13211f;color:#fff;font:400 66px/1.2 "Alfa Slab One"}
    p{position:absolute;left:60px;margin:0;font:400 53px/1.25 "Alfa Slab One";top:240px;letter-spacing:-.01em}
    span{position:absolute;left:60px;top:512px;font:600 27px/1.45 "Commissioner"}
  </style><i class="c"></i><i class="s"></i><img src="data:image/png;base64,${png.toString("base64")}"><b>Mộng</b><p>Kệ gỗ ráp mộng,<br>không một con ốc</p><span>Chọn cỡ, tháo thử kệ 3D,<br>coi giá liền</span>`);
  await page.evaluate(() => Promise.all(['58px "Alfa Slab One"', '600 27px "Commissioner"'].map((f) => document.fonts.load(f, "Mộng chọn cỡ"))));
  await page.waitForTimeout(300);
  await sharp(await page.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(new URL("../public/chia-se.jpg", import.meta.url).pathname.slice(1));
  console.log("chia-se.jpg");
}
await browser.close();
