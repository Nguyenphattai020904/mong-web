// Bài thử riêng của Mộng: node kiem/thu.mjs [chữ có trong tên nhóm]
// Phần tính toán ở tinh.mjs. Phần dưới đây bấm thật trên bản đã build (npm run build), có CSP như lúc chạy thật.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";
import { cao, chuKe, dem, GO, MAC_DINH } from "../src/ke.mjs";
import sharp from "sharp";
import { CO } from "../src/xuong.mjs";
import tinh from "./tinh.mjs";

const { chromium } = createRequire("D:/TAI/de-web/mau-3d/package.json")("playwright-core");
const goc = path.resolve(import.meta.dirname, "../dist");
const loc = process.argv[2];
let dat = 0;
const hong = [];
const thu = (ten, ok, them = "") => (ok ? dat++ : hong.push(`${ten}  ${typeof them === "string" ? them : JSON.stringify(them)}`.slice(0, 500)));

/* ---------- Phục vụ dist kèm _headers ---------- */
const LOAI = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const dau = Object.fromEntries(fs.readFileSync(goc + "/_headers", "utf8").split(/\r?\n/).slice(1).filter((l) => /^\s+[\w-]+:/.test(l)).map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
const may = http.createServer((q, s) => {
  let f = path.join(goc, q.url.split("?")[0]);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  const co = f.startsWith(goc) && fs.existsSync(f);
  s.writeHead(co ? 200 : 404, { ...dau, "Content-Type": LOAI[path.extname(f)] ?? "application/octet-stream" }).end(co ? fs.readFileSync(f) : "");
});
await new Promise((r) => may.listen(0, r));
const U = `http://localhost:${may.address().port}/`;

const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const mo = async ({ w = 1440, h = 900, q = "", muc, phang, doi = true, ...o } = {}) => {
  const nho = w < 700;
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: nho, hasTouch: nho, locale: "vi-VN", ...o });
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  p.loi = [];
  p.ra = [];
  p.on("pageerror", (e) => p.loi.push(e.message));
  p.on("console", (m) => m.type() === "error" && p.loi.push(m.text()));
  p.on("request", (r) => (r.method() !== "GET" || !r.url().startsWith(U)) && !r.url().startsWith("data:") && p.ra.push(r.url()));
  await p.addInitScript(({ muc, phang }) => {
    if (muc) try { localStorage.setItem("mong-chuyen-dong", muc); } catch {}
    if (phang) HTMLCanvasElement.prototype.getContext = () => null;
    window.__cho = 0; // số khung hình đang chờ vẽ
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => (window.__cho++, raf((t) => (window.__cho--, f(t))));
    window.__ve = 0; // đếm số lần gọi máy vẽ
    const g = WebGL2RenderingContext.prototype;
    for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const f = g[k]; g[k] = function (...a) { window.__ve++; return f.apply(this, a); }; }
  }, { muc, phang });
  await p.goto(U + q);
  if (doi && !phang && o.javaScriptEnabled !== false && muc !== "off") await p.waitForSelector("[data-song]");
  return p;
};
const chuK = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.textContent])));
const so = (p) => p.locator(".ghi-chu .so").allTextContents();
const muc = (p) => p.locator("[data-thao]").evaluate((e) => +e.value);
const loiThao = (p) => p.locator("[data-loi-thao]").textContent();
/** Chờ vòng vẽ dừng hẳn: không còn khung hình nào đang chờ, số lần vẽ không đổi. Không đoán theo thời gian, vì máy bận thì vẽ chậm. */
const yen = (p, han = 12000) => p.evaluate(async (han) => {
  const t0 = performance.now();
  for (let n = -1, dung = 0; performance.now() - t0 < han; ) {
    await new Promise((r) => setTimeout(r, 100));
    if (window.__cho === 0 && window.__ve === n) { if (++dung >= 2) return Math.round(performance.now() - t0); } else dung = 0;
    n = window.__ve;
  }
  return 0;
}, han);
/** Hai hình lệch nhau nhiều nhất bao nhiêu nấc màu (0 tới 255). */
const khac = async (a, b) => {
  const [x, y] = await Promise.all([a, b].map((h) => sharp(h).removeAlpha().raw().toBuffer()));
  if (x.length !== y.length) return 255;
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i]));
  return m;
};
/** Bấm ở phần dưới thì trang cuộn về kệ. Kệ ngoài màn hình không vẽ, nên phải chờ tới nơi rồi mới chờ yên. */
const veToiKe = async (p) => {
  await p.waitForFunction(() => scrollY < 120);
  await yen(p);
};
const denMuc = (p, v) => p.waitForFunction((v) => +document.querySelector("[data-thao]").value === v, v).then(() => true, () => false);
const kho = (ke) => { const { ngang, tang, go } = ke; return `?ngang=${ngang}&tang=${tang}&go=${go}`; };
/** So mọi chỗ trên trang với bảng tính. Trả về chỗ sai đầu tiên. */
const lech = async (p, ke, { song = true } = {}) => {
  const chu = chuKe(ke), co = await chuK(p);
  for (const [k, v] of Object.entries(co)) if (chu[k] !== v) return `${k}: trang "${v}", đúng "${chu[k]}"`;
  if (song) { const s = (await so(p)).join(","); if (s !== `ngang ${ke.ngang},cao ${cao(ke.tang)},sâu 30`) return "số đo cạnh kệ: " + s; }
  const ve = await p.locator(".ve-nho .so-do").allTextContents();
  if (!ve.join().includes(`ngang ${ke.ngang}`) || !ve.join().includes(`cao ${cao(ke.tang)}`)) return "bản vẽ: " + ve;
  const tin = await p.locator("[data-tin]").textContent();
  if (!tin.includes(chu.tong) || !tin.includes(kho(ke)) || !tin.includes(`${ke.tang} tầng`) || !tin.includes(`gỗ ${chu.go}`)) return "tin nhắn: " + tin;
  const dang = await p.evaluate(() => { const f = document.querySelector("[data-phieu]").elements; return [f.ngang.value, f.tang.value, f.go.value].join(); });
  if (dang !== [ke.ngang, ke.tang, ke.go].join()) return "phiếu: " + dang;
  const u = new URL(p.url()).search;
  if (u !== (JSON.stringify(ke) === JSON.stringify(MAC_DINH) ? "" : kho(ke))) return "thanh địa chỉ: " + u;
  return "";
};

const NHOM = {
  async "chỉnh kệ"() {
    const p = await mo();
    await denMuc(p, 0);
    thu("mới vào: kệ 80 cm, bốn tầng, cao su, mọi số khớp nhau", !(await lech(p, MAC_DINH)), await lech(p, MAC_DINH));
    await p.locator("#p-ngang").focus();
    await p.keyboard.press("ArrowRight");
    await yen(p);
    let ke = { ...MAC_DINH, ngang: 85 };
    thu("phím mũi tên trên cây thước: thêm 5 cm, đổi đủ mọi chỗ", !(await lech(p, ke)), await lech(p, ke));
    const o = await p.locator("#p-ngang").boundingBox();
    await p.mouse.click(o.x + 11 + ((o.width - 22) * 50) / 60, o.y + o.height / 2);
    await p.locator('.tang label:has([value="6"])').click();
    await p.locator('.go label:has([value="oc-cho"])').click();
    await yen(p);
    ke = { ngang: 110, tang: 6, go: "oc-cho" };
    thu("bấm chuột chọn 110 cm, 6 tầng, óc chó: đổi đủ mọi chỗ", !(await lech(p, ke)), await lech(p, ke));
    thu("đọc giá mới cho người dùng trình đọc màn hình", (await p.waitForFunction((t) => document.querySelector("[data-noi]").textContent.includes(t), chuKe(ke).tong).then(() => 1, () => 0)) === 1);
    await p.reload();
    await p.waitForSelector("[data-song]");
    await yen(p);
    thu("tải lại trang vẫn còn chiếc kệ đang chọn", !(await lech(p, ke)), await lech(p, ke));
    let sai = "";
    const vai = [[60, 2, "cao-su"], [120, 6, "dua-lao"], [95, 3, "xoan-dao"], [80, 4, "cao-su"], [70, 5, "oc-cho"]].map(([ngang, tang, go]) => ({ ngang, tang, go }));
    for (const k of vai) {
      await p.evaluate((k) => {
        const f = document.querySelector("[data-phieu]"), e = f.elements;
        e.ngang.value = k.ngang; e.tang.value = k.tang; e.go.value = k.go;
        f.dispatchEvent(new Event("input", { bubbles: true }));
      }, k);
      await yen(p);
      sai ||= await lech(p, k);
    }
    thu("đổi liên tiếp năm cỡ khác nhau, lần nào cũng khớp", !sai, sai);
    await p.locator(`[data-chon-go="dua-lao"]`).click();
    await veToiKe(p);
    thu("nút đổi gỗ ở phần bốn thứ gỗ: đổi đúng và cuộn về kệ", !(await lech(p, { ngang: 70, tang: 5, go: "dua-lao" })) && (await p.evaluate(() => scrollY)) < 120, await lech(p, { ngang: 70, tang: 5, go: "dua-lao" }));
    thu("chỉ một loại gỗ mang nhãn đang dùng", (await p.locator(".gia .roi:visible").count()) === 1 && (await p.locator("[data-chon-go=dua-lao] .roi").isVisible()));
    await p.locator(".hang a").nth(2).click();
    await veToiKe(p);
    thu("bấm một cỡ hay đóng: kệ đổi đúng cỡ đó", !(await lech(p, CO[2].ke)), await lech(p, CO[2].ke));
    thu("chỉnh kệ xong không có lỗi nào trong console", !p.loi.length, p.loi);
    await p.context().close();
  },

  async "mở bằng link"() {
    for (const [q, ke, ten] of [
      ["?ngang=105&tang=3&go=xoan-dao", { ngang: 105, tang: 3, go: "xoan-dao" }, "link gửi cho nhau mở ra đúng chiếc kệ"],
      ["?ngang=999&tang=abc&go=%3Cimg%20src%3Dx%3E", { ngang: 120, tang: 4, go: "cao-su" }, "link sai số thì về cỡ gần nhất, không lỗi"],
    ]) {
      const p = await mo({ q });
      await yen(p);
      const l = await lech(p, ke).then((x) => (x.startsWith("thanh địa chỉ") ? "" : x));
      thu(ten, !l && !p.loi.length, l || p.loi);
      await p.context().close();
    }
  },

  async "tháo ráp bằng chuột"() {
    const p = await mo();
    await yen(p);
    const cho = p.locator("[data-cho]");
    const kin = await cho.screenshot();
    const o = await p.locator("[data-thao]").boundingBox();
    const x = (t) => o.x + 13 + (o.width - 26) * t, y = o.y + o.height / 2;
    await p.mouse.move(x(0), y);
    await p.mouse.down();
    await p.mouse.move(x(0.45), y, { steps: 8 });
    await p.waitForTimeout(400);
    const giua = [await muc(p), await loiThao(p)];
    const ho = await cho.screenshot();
    thu("kéo nửa chừng: khung hông rời ra, chữ nói đúng việc đang làm", Math.abs(giua[0] - 45) <= 2 && /khung hông/.test(giua[1]) && !ho.equals(kin), giua);
    await p.mouse.up();
    thu("thả ra: kệ tự ráp lại", (await denMuc(p, 0)) && /thả ra thì kệ tự ráp/.test(await loiThao(p)));
    await yen(p);
    const lai = await khac(await cho.screenshot(), kin);
    thu("ráp lại rồi thì hình y như lúc đầu", lai === 0, `lệch ${lai} nấc`);
    await p.mouse.move(x(0), y);
    await p.mouse.down();
    await p.mouse.move(x(1) + 20, y, { steps: 10 });
    await p.mouse.up();
    await yen(p);
    thu("kéo hết: kệ nằm rời, ghi đúng số món, hiện tên từng loại món", (await muc(p)) === 100 && (await loiThao(p)).includes(`${dem(MAC_DINH).tong} món gỗ`) && (await p.locator(".ghi-chu .ten").evaluateAll((l) => l.every((e) => +e.style.opacity === 1))), await loiThao(p));
    thu("đang rời thì số đo ẩn đi", await p.locator(".ghi-chu .so").evaluateAll((l) => l.every((e) => +e.style.opacity === 0)));
    await p.locator('.tang label:has([value="6"])').click();
    await yen(p);
    thu("đang rời mà thêm tầng: số món đổi theo", (await loiThao(p)).includes(`${dem({ ...MAC_DINH, tang: 6 }).tong} món gỗ`), await loiThao(p));
    await p.locator('.tang label:has([value="4"])').click();
    await p.locator("[data-nut-thao]").click();
    thu("nút Ráp lại: về ráp kín", (await denMuc(p, 0)) && (await p.locator("[data-nut-thao]").textContent()) === "Tháo rời hết");
    await yen(p);
    // kéo ngay trên chiếc kệ
    const c = await cho.boundingBox();
    await p.mouse.move(c.x + c.width * 0.4, c.y + c.height * 0.5);
    await p.mouse.down();
    await p.mouse.move(c.x + c.width * 0.65, c.y + c.height * 0.5, { steps: 8 });
    await p.waitForTimeout(300);
    const tren = await muc(p);
    await p.mouse.up();
    thu("kéo ngay trên chiếc kệ cũng tháo, thả cũng ráp lại", tren > 25 && (await denMuc(p, 0)), `${tren}`);
    // bàn phím
    await yen(p);
    await p.locator("[data-thao]").focus();
    for (let i = 0; i < 3; i++) await p.keyboard.press("PageUp");
    await p.waitForTimeout(500);
    const ban = await muc(p);
    await p.keyboard.press("End");
    await yen(p);
    const cuoi = [await muc(p), await p.locator("[data-thao]").getAttribute("aria-valuetext")];
    await p.keyboard.press("Home");
    thu("bàn phím tháo ráp được, có lời cho trình đọc màn hình", ban > 5 && cuoi[0] === 100 && /48 món/.test(cuoi[1]) && (await denMuc(p, 0)), [ban, ...cuoi]);
    await p.locator("[data-nut-gan]").click();
    await yen(p);
    const gan = await p.evaluate(() => ({ kinh: +document.querySelector(".kinh").style.opacity, bam: document.querySelector("[data-nut-gan]").getAttribute("aria-pressed"), so: Math.max(...[...document.querySelectorAll(".ghi-chu .so")].map((e) => +e.style.opacity)) }));
    thu("xem gần khớp mộng: phóng vào khung riêng, số đo ẩn", gan.kinh === 1 && gan.bam === "true" && gan.so === 0, gan);
    await p.locator("[data-nut-gan]").click();
    await yen(p);
    const lui = await khac(await cho.screenshot(), kin);
    thu("lùi ra thì hình y như lúc đầu", lui === 0, `lệch ${lui} nấc`);
    thu("tháo ráp xong không có lỗi nào trong console", !p.loi.length, p.loi);
    await p.context().close();
  },

  async "ngón tay trên điện thoại"() {
    const p = await mo({ w: 390, h: 800 });
    await yen(p);
    const cdp = await p.context().newCDPSession(p);
    const vuot = async (x0, y0, x1, y1, giu = 0) => {
      const cham = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
      await cham("touchStart", x0, y0);
      for (let i = 1; i <= 12; i++) { await cham("touchMove", x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12); await p.waitForTimeout(16); }
      if (giu) await p.waitForTimeout(giu);
      const t = await muc(p);
      await cham("touchEnd");
      return t;
    };
    const t1 = await vuot(195, 520, 195, 260);
    await p.waitForTimeout(500);
    const cuon = await p.evaluate(() => scrollY);
    thu("vuốt dọc trên chiếc kệ: trang cuộn, kệ không bị tháo", cuon > 120 && t1 === 0 && (await muc(p)) === 0, `cuộn ${cuon}, tháo ${t1}`);
    await p.evaluate(() => scrollTo(0, 0));
    await yen(p);
    const t2 = await vuot(120, 450, 290, 455, 300);
    thu("vuốt ngang trên chiếc kệ: kệ tháo ra, trang đứng yên, thả thì ráp lại", t2 > 40 && (await p.evaluate(() => scrollY)) < 5 && (await denMuc(p, 0)), `tháo ${t2}`);
    const nut = await p.evaluate(() => [...document.querySelectorAll(".hero a, .hero button, .hero label, .hero input[type=range], .thanh-day a")].filter((e) => e.checkVisibility() && !e.closest("p:not(.nut)")).map((e) => [e.textContent.trim().slice(0, 16) || e.name, Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 24));
    thu("chỗ bấm trong màn đầu cao từ 24 px", !nut.length, nut);
    thu("thanh dưới cùng ghi đúng giá", (await p.locator(".thanh-day b").textContent()) === chuKe(MAC_DINH).tong);
    thu("điện thoại không có lỗi nào trong console", !p.loi.length, p.loi);
    await p.context().close();
  },

  async "ngừng vẽ"() {
    const p = await mo();
    const ms = await yen(p);
    const ve = () => p.evaluate(async () => { const a = window.__ve; await new Promise((r) => setTimeout(r, 900)); return window.__ve - a; });
    thu("đứng yên thì ngừng vẽ hẳn", ms > 0 && (await ve()) === 0, `${ms}`);
    await p.locator("[data-nut-thao]").click();
    await p.waitForTimeout(250);
    const dang = await ve();
    await p.evaluate(() => scrollTo(0, 2600));
    await p.waitForTimeout(300);
    const ngoai = await ve();
    thu("cuộn khỏi màn hình lúc đang tháo thì ngừng vẽ", dang > 0 && ngoai === 0, `${dang} ${ngoai}`);
    await p.evaluate(() => scrollTo(0, 0));
    thu("cuộn về thì tháo tiếp cho xong", await denMuc(p, 100));
    const ca = await yen(p);
    await p.evaluate(() => document.querySelector(".lop canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await p.waitForTimeout(300);
    await p.locator('.tang label:has([value="3"])').click();
    thu("máy giật mất 3D giữa chừng: về bản vẽ, giá vẫn tính", ca > 0 && (await p.locator(".ban-ve svg").isVisible()) && (await p.locator("[data-thao-hop]").isHidden()) && (await p.locator(".phieu [data-k=tong]").textContent()) === chuKe({ ...MAC_DINH, tang: 3 }).tong);
    await p.context().close();
  },

  async "máy không có 3D"() {
    const p = await mo({ w: 390, h: 800, phang: true });
    await p.waitForTimeout(400);
    thu("không WebGL: có hình tĩnh kèm số đo, giấu thanh tháo", (await p.locator(".tinh").isVisible()) && (await p.locator(".do-tinh").innerText()).replace(/\s+/g, " ").trim() === "ngang 80 cao 120 sâu 30" && (await p.locator("[data-thao-hop]").isHidden()));
    await p.locator('.tang label:has([value="5"])').click();
    await p.locator('.go label:has([value="xoan-dao"])').click();
    const ke = { ngang: 80, tang: 5, go: "xoan-dao" };
    const mau = await p.locator(".ban-ve .go:not(.sau)").first().evaluate((e) => getComputedStyle(e).fill);
    thu("không WebGL: đổi cỡ thì bản vẽ, giá, tin nhắn đổi theo", !(await lech(p, ke, { song: false })) && (await p.locator(".ban-ve").textContent()).includes("cao 154") && !(await p.locator(".tinh").isVisible()), await lech(p, ke, { song: false }));
    thu("bản vẽ có màu gỗ đang chọn, không bị đen", mau === "rgb(185, 122, 85)", mau);
    thu("không WebGL: không có lỗi nào trong console", !p.loi.length, p.loi);
    await p.context().close();
  },

  async "mức chuyển động"() {
    let p = await mo({ muc: "off" });
    await p.waitForTimeout(1500);
    const a = await p.screenshot();
    await p.waitForTimeout(500);
    thu("mức Tắt: đứng yên, cạnh kệ vẫn có số đo", a.equals(await p.screenshot()) && (await p.locator(".do-tinh span").first().isVisible()));
    await p.locator('.tang label:has([value="5"])').click();
    await p.waitForSelector("[data-song]");
    await p.waitForTimeout(700);
    thu("mức Tắt: đổi tầng vẫn đúng", !(await lech(p, { ...MAC_DINH, tang: 5 })), await lech(p, { ...MAC_DINH, tang: 5 }));
    await p.locator("[data-nut-thao]").click();
    await p.waitForFunction(() => +document.querySelector("[data-thao]").value === 100);
    const giua = await p.evaluate(async () => { // từ lúc bấm Ráp lại, chỉ được thấy 100 rồi 0
      const e = document.querySelector("[data-thao]"), thay = new Set();
      document.querySelector("[data-nut-thao]").click();
      for (const t0 = performance.now(); performance.now() - t0 < 900; ) { thay.add(+e.value); await new Promise(requestAnimationFrame); }
      return [...thay];
    });
    thu("mức Tắt: tháo ráp là đổi hình liền, không chạy qua khúc giữa", giua.every((v) => v === 0 || v === 100) && giua.at(-1) === 0, giua);
    await p.context().close();

    p = await mo({ reducedMotion: "reduce", doi: false });
    thu("máy đặt giảm chuyển động thì tự vào mức Tắt", (await p.evaluate(() => document.documentElement.dataset.motion)) === "off");
    await p.context().close();

    p = await mo({ muc: "full" });
    await yen(p);
    const x = await p.locator("[data-cho]").screenshot();
    await p.mouse.move(700, 200);
    await p.mouse.move(1300, 700, { steps: 5 });
    await yen(p);
    const nghieng = !(await p.locator("[data-cho]").screenshot()).equals(x);
    await p.locator('.motion label:has([value="some"])').click();
    await yen(p);
    await p.mouse.move(700, 300, { steps: 4 });
    await yen(p);
    const y = await p.locator("[data-cho]").screenshot();
    await p.mouse.move(1200, 600, { steps: 4 });
    await yen(p);
    thu("mức Nhiều: phối cảnh nghiêng theo chuột, mức Vừa thì không", nghieng && y.equals(await p.locator("[data-cho]").screenshot()));
    await p.context().close();

    p = await mo();
    await p.locator('.motion label:has([value="off"])').click();
    await p.reload();
    thu("nhớ mức đã chọn sau khi tải lại", (await p.evaluate(() => document.documentElement.dataset.motion)) === "off" && (await p.locator('.motion [value="off"]').isChecked()));
    await p.context().close();
  },

  async "đặt kệ"() {
    const p = await mo({ q: "?ngang=100&tang=3&go=dua-lao" });
    const nut = p.locator("[data-dat] button[type=submit]");
    await nut.click();
    thu("bỏ trống: báo hai lỗi, đưa con trỏ về ô đầu", (await p.locator("#loi-ten").textContent()) && (await p.locator("#loi-dt").textContent()) && (await p.evaluate(() => document.activeElement.id)) === "d-ten" && (await p.locator("[data-xong]").isHidden()));
    await p.locator("#d-ten").fill("Lan <b>x</b>");
    await p.locator("#d-dt").fill("12345");
    await nut.click();
    thu("số điện thoại sai thì giữ lại, không báo xong", (await p.locator("#loi-dt").textContent()).includes("10 số") && (await p.locator("#loi-ten").textContent()) === "" && (await p.locator("[data-xong]").isHidden()));
    await p.locator("#d-dt").fill("+84 900 000 111");
    await p.locator("#d-noi").fill("Mỏ Cày, Bến Tre");
    await p.locator("#d-dan").fill("Để bếp");
    await nut.click();
    const tin = await p.locator("[data-tin]").textContent();
    thu("đủ thông tin: nói rõ là bản mẫu, không gửi đi đâu", (await p.locator("[data-xong]").isVisible()) && (await p.locator("[data-xong]").textContent()).includes("không gửi đi đâu"));
    thu("tin nhắn có đủ kệ, giá, link, chỗ giao, lời dặn, tên; chữ khách gõ không thành mã", [chuKe({ ngang: 100, tang: 3, go: "dua-lao" }).tong, "?ngang=100&tang=3&go=dua-lao", "Giao tới: Mỏ Cày, Bến Tre", "Dặn thêm: Để bếp", "Lan <b>x</b>, +84 900 000 111"].every((x) => tin.includes(x)) && (await p.locator("[data-tin] b").count()) === 0, tin);
    thu("không có gì gửi ra ngoài trang", !p.ra.length, p.ra);
    await p.context().close();
  },

  async "tắt JavaScript"() {
    const p = await mo({ w: 390, h: 800, javaScriptEnabled: false });
    const t = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    thu("tắt JavaScript: còn đủ kệ, số đo, giá bốn gỗ, năm cỡ, cách ráp, số gọi", (await p.locator(".tinh").isVisible()) && ["ngang 80", "cao 120", "sâu 30", "Gõ nêm xuống", "Vai mộng", "đang tắt JavaScript", ...CO.map((c) => c.ten)].every((x) => t.includes(x)) && GO.every((g) => t.replaceAll("\u00a0", " ").includes(chuKe(MAC_DINH)[`gia-${g.id}`].replaceAll("\u00a0", " "))) && (await p.locator('a[href="tel:0900000325"]').count()) >= 3);
    await p.context().close();
  },

  async "số đo tĩnh trùng số đo 3D"() {
    await Promise.all([390, 1440].map(async (w) => {
      const p = await mo({ w, h: w < 700 ? 800 : 900 });
      await yen(p);
      const r = await p.evaluate(() => {
        const o = (s) => [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
        const a = o(".do-tinh span"), b = o(".ghi-chu .so");
        const n = document.querySelector("[data-nen]"), v = getComputedStyle(n), k = document.querySelector("[data-cho]").getBoundingClientRect();
        const m = Math.min(k.width / 138, k.height / 145);
        return { so: Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))), san: Math.abs(parseFloat(v.getPropertyValue("--y-san")) - (k.height - m * 36.6)), chan: Math.abs(parseFloat(v.getPropertyValue("--y-chan")) - (k.height - m * 101.8)) };
      });
      thu(`${w}: 3D thế chỗ hình tĩnh mà số đo, tường, sàn không nhảy (lệch dưới 1,5 px)`, r.so < 1.5 && r.san < 1.5 && r.chan < 1.5, r);
      await p.context().close();
    }));
  },

  async "màn hẹp"() {
    // khung hero giấu phần tràn, nên phải tự soi từng miếng chữ xem có lọt ra ngoài mép không
    for (const w of [188, 320, 360]) {
      const p = await mo({ w, h: 700 });
      await yen(p);
      const cat = await p.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => !e.closest(".hang, .lop, .do-tinh, .ban-ve, .hide, svg, noscript") && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.checkVisibility()).filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return b.right > innerWidth + 0.5 || b.left < -0.5; }).map((e) => e.textContent.trim().slice(0, 30)));
      thu(`màn ${w} px: không chữ nào bị cắt ở mép`, !cat.length, cat);
      await p.context().close();
    }
  },

  async "nặng nhẹ"() {
    const js = fs.readdirSync(goc + "/_astro").filter((f) => f.endsWith(".js")).map((f) => [f, gzipSync(fs.readFileSync(`${goc}/_astro/${f}`)).length]);
    const tong = js.reduce((s, [, n]) => s + n, 0) + gzipSync(fs.readFileSync(goc + "/chuyen-dong.js")).length;
    thu(`cả trang dưới 200 KB JavaScript nén (đang ${Math.round(tong / 1024)} KB)`, tong < 200 * 1024, js);
    const html = fs.readFileSync(goc + "/index.html", "utf8");
    thu("phần 3D không nằm trong lần tải đầu", !js.filter(([, n]) => n > 30_000).some(([f]) => html.includes(f)));
    thu("không có style hay mã viết thẳng trong HTML (CSP chặn)", !/ style="/.test(html) && !/<style/.test(html) && !/<script(?![^>]*src=)/.test(html));
    thu("phông có giấy phép đi kèm", ["OFL-alfa-slab-one.txt", "OFL-commissioner.txt"].every((f) => fs.existsSync(new URL(`../src/fonts/${f}`, import.meta.url))));
  },
};

const t0 = Date.now();
if (!loc) tinh(thu);
// Ba trang một lúc, máy còn chạy việc khác.
const hang = Object.entries(NHOM).filter(([k]) => !loc || k.includes(loc));
await Promise.all([1, 2, 3].map(async () => { for (let v; (v = hang.shift()); ) await v[1]().catch((e) => hong.push(`${v[0]}: đứt giữa chừng, ${e.message.slice(0, 300)}`)); }));
await browser.close();
may.close();
for (const h of hong) console.log("HỎNG  " + h);
console.log(`${dat} đạt, ${hong.length} hỏng, ${Math.round((Date.now() - t0) / 1000)} giây.`);
process.exitCode = hong.length ? 1 : 0;
