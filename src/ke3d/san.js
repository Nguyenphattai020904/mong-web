// Điều khiển sân khấu 3D: kéo để tháo, thả thì ráp lại, đổi cỡ, đổi gỗ, nhìn gần khớp, ghi số đo.
// Chỉ vẽ khi có gì đổi hoặc hình chưa mịn, và chỉ khi khung còn trên màn hình.
import { cao, SAU } from "../ke.mjs";
import { taoCanh, TUONG } from "./canh.js";
import { datKhung, khung, vachDo } from "./khung.js";

const NS = "http://www.w3.org/2000/svg";
const kep = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const em = (x) => x * x * (3 - 2 * x);

/**
 * lop: lớp phủ cả khung hero; cho: ô dành cho kệ; nen: lớp tường và sàn.
 * muc(): mức chuyển động đang chọn. bao: { t(t), hien() } báo ra trang.
 */
export async function moSan({ lop, cho, nen, ke: keDau, muc, bao }) {
  // Khung nhìn gần: có tường sàn riêng, nên chữ và nút bên ngoài không bị gỗ tràn ra sau lưng.
  const kinh = Object.assign(document.createElement("div"), { className: "kinh" });
  kinh.append(Object.assign(document.createElement("i"), { className: "chan-tuong" }), Object.assign(document.createElement("i"), { className: "san" }));
  const vien = Object.assign(document.createElement("div"), { className: "vien" });
  const canvas = document.createElement("canvas");
  const s = taoCanh(canvas); // máy không có WebGL2 thì ném lỗi, trang giữ hình tĩnh
  const nho = matchMedia("(max-width: 700px)").matches;
  const DU = nho ? 48 : 80; // đủ mẫu thì hình mịn, ngừng vẽ
  const yen = () => muc() === "off";

  const h = { ngang: keDau.ngang, tang: keDau.tang, H: cao(keDau.tang), go: keDau.go, goTu: keDau.go, goT: 1, t: 0, g: 0, px: 0, py: 0, moi: 1, tu: keDau.tang };
  const d = { ngang: h.ngang, H: h.H, t: 0, g: 0, px: 0, py: 0 };
  let ve = null; // hoạt cảnh của t: { tu, den, luc, dai }
  let gan = null; // hoạt cảnh nhìn gần
  let go = 0; // vừa ráp xong, gõ nêm cái cuối: giây còn lại
  let kinhO = [0, 0, 0, 0]; // khung nhìn gần cách mép trên, phải, dưới, trái của lớp vẽ bao nhiêu px
  let W = 0, HH = 0, o = null, dpr = 1, song = false, thay = true, mat = false;

  /* ---------- Lớp ghi chú ---------- */
  const svg = document.createElementNS(NS, "svg");
  svg.classList.add("vach");
  const duong = (lop) => {
    const e = document.createElementNS(NS, "path");
    e.setAttribute("class", lop);
    return svg.appendChild(e);
  };
  const pDo = duong("do"), pTen = duong("ten");
  const lopChu = document.createElement("div");
  lopChu.className = "ghi-chu";
  const the = (lop, chu = "") => lopChu.appendChild(Object.assign(document.createElement("span"), { className: lop, textContent: chu }));
  const so = { ngang: the("so"), cao: the("so"), sau: the("so", `sâu ${SAU}`) };
  const TEN = [["nem", "nêm"], ["chan", "chân"], ["xa-hong", "xà hông"], ["mat", "mặt kệ"], ["xa-lung", "xà lưng"], ["chot", "chốt"]].map(([loai, chu]) => ({ loai, e: the("ten", chu) }));
  lop.append(kinh, canvas, vien, svg, lopChu);

  /** Món nào đại diện cho từng cái tên, và tên đặt lệch bao nhiêu px. */
  const daiDien = () => {
    const tim = (f) => s.list.findIndex(f);
    const T = h.tang - 1;
    return {
      nem: [tim((m) => m.loai === "nem" && m.ben > 0 && m.truoc < 0 && m.tang === T), 0, -30],
      chan: [tim((m) => m.loai === "chan" && m.ben < 0 && m.truoc > 0), 0, 0],
      "xa-hong": [tim((m) => m.loai === "xa-hong" && m.ben < 0 && m.tang === 0), 34, 26],
      mat: [tim((m) => m.loai === "mat" && m.tang === T), 0, -26],
      "xa-lung": [tim((m) => m.loai === "xa-lung"), 0, 0],
      chot: [tim((m) => m.loai === "chot" && m.ben > 0 && m.truoc > 0), 4, 28],
    };
  };
  const giua = (m) => [0, 1, 2].map((a) => (Math.min(...m.go.map((b) => b[a])) + Math.max(...m.go.map((b) => b[a + 3]))) / 2);
  const p = (x, y, z) => s.chieu2(x, y, z, W, HH);
  const dat = (e, x, y, mo) => {
    e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    e.style.opacity = mo;
  };
  const L = (...q) => q.map(([x, y], i) => `${i % 2 ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const ghiChu = () => {
    const mDo = kep(1 - h.t / 0.07) * kep(1 - h.g * 4);
    const mTen = kep((h.t - 0.76) / 0.16) * kep(1 - h.g * 4);
    pDo.style.opacity = mDo;
    pTen.style.opacity = mTen;
    if (mDo > 0) {
      const v = vachDo({ ngang: h.ngang, H: h.H }, p);
      pDo.setAttribute("d", v.d);
      so.ngang.textContent = `ngang ${Math.round(h.ngang)}`;
      so.cao.textContent = `cao ${Math.round(h.H)}`;
      dat(so.ngang, ...v.ngang, mDo);
      dat(so.cao, Math.max(v.cao[0], 34), v.cao[1], mDo);
      dat(so.sau, Math.min(v.sau[0] + 30, W - 32), v.sau[1] + 6, mDo);
    } else for (const e of Object.values(so)) e.style.opacity = 0;
    if (mTen > 0) {
      const dd = daiDien();
      let duongNoi = [];
      for (const { loai, e } of TEN) {
        const [i, dx, dy] = dd[loai];
        const m = s.list[i], c = s.cho(i);
        const g = m && giua(m);
        if (!m) { e.style.opacity = 0; continue; }
        const [x, y] = p(g[0] + c.x, g[1] + c.y, g[2] + c.z);
        if (dx || dy) duongNoi.push([x, y], [x + dx, y + dy]);
        dat(e, kep(x + dx, 30, W - 30), y + dy, mTen);
      }
      pTen.setAttribute("d", L(...duongNoi));
    } else for (const { e } of TEN) e.style.opacity = 0;
  };

  /* ---------- Đặt cảnh theo trạng thái đang hiện ---------- */
  let daDung = "";
  const day = (i, m, v) => {
    if (h.moi < 1 && (m.tang ?? -1) >= h.tu && (m.loai === "mat" || m.loai === "nem")) v.y += (1 - em(h.moi)) * 46;
    if (go > 0) {
      const f = go / 0.32, r = Math.sin((1 - f) * 16) * f * f;
      if (m.loai === "nem") v.y -= Math.abs(r) * 0.7;
      else v.y -= r * 0.1;
    }
  };
  const canh = () => {
    const khoa = `${h.ngang.toFixed(2)} ${h.tang} ${h.H.toFixed(2)}`;
    if (khoa !== daDung) s.dung({ ngang: h.ngang, tang: h.tang, H: h.H }), (daDung = khoa);
    s.go(h.goTu, h.go, em(h.goT));
    s.thao(h.t, day);
    const k = khung({ ngang: h.ngang, tang: h.tang, H: h.H }, h.t, h.g);
    k.mat[0] += h.px * 30;
    k.mat[1] += h.py * 18;
    const { cua } = datKhung(k, { ...o, giua: em(h.g) }, W, HH);
    s.nhin(k.mat, cua, k.vung);
    const px = (n) => `${n.toFixed(1)}px`;
    const vach = (e, y0) => {
      e.style.setProperty("--y-san", px(p(0, 0, TUONG)[1] - y0));
      e.style.setProperty("--y-chan", px(p(0, 78, TUONG)[1] - y0));
    };
    if (h.g > 0) {
      const g = Math.min(1, em(h.g) * 1.6), l = kinhO.map((v) => v * g);
      canvas.style.clipPath = `inset(${l.map(px).join(" ")})`;
      kinh.style.inset = vien.style.inset = l.map(px).join(" ");
      kinh.style.opacity = vien.style.opacity = g;
      vach(kinh, l[0]);
    } else {
      canvas.style.clipPath = "none";
      kinh.style.opacity = vien.style.opacity = 0;
      vach(nen, o.y);
    }
    ghiChu();
  };

  /** Bước tới trạng thái muốn có. Trả về true nếu còn đang đổi. */
  const tien = (v, den, dt, nhanh, eps) => (Math.abs(den - v) < eps ? den : v + (den - v) * (1 - Math.exp(-dt * nhanh)));
  const buoc = (luc, dt) => {
    const truoc = JSON.stringify(h) + go;
    if (yen()) {
      Object.assign(h, { ngang: d.ngang, H: d.H, goT: 1, moi: 1, px: 0, py: 0, t: ve ? ve.den : d.t, g: gan ? gan.den : h.g });
      if (ve) d.t = ve.den;
      ve = gan = null;
      go = 0;
    } else {
      h.ngang = tien(h.ngang, d.ngang, dt, 16, 0.05);
      h.H = tien(h.H, d.H, dt, 13, 0.05);
      h.px = tien(h.px, d.px, dt, 6, 0.004);
      h.py = tien(h.py, d.py, dt, 6, 0.004);
      h.goT = Math.min(1, h.goT + dt / 0.35);
      h.moi = Math.min(1, h.moi + dt / 0.55);
      go = Math.max(0, go - dt);
      if (ve) {
        const x = kep((luc - ve.luc) / ve.dai);
        const e = ve.den < ve.tu ? em(x) * 0.62 + x * 0.38 : em(x);
        h.t = d.t = ve.tu + (ve.den - ve.tu) * e;
        if (x >= 1) {
          if (ve.den === 0 && ve.tu > 0.04) go = 0.32;
          const tiep = ve.tiep;
          ve = null;
          tiep?.();
        }
      } else h.t = tien(h.t, d.t, dt, 22, 0.0015);
      if (gan) {
        const x = kep((luc - gan.luc) / 750);
        h.g = gan.tu + (gan.den - gan.tu) * em(x);
        if (x >= 1) gan = null;
      }
    }
    return truoc !== JSON.stringify(h) + go;
  };

  /* ---------- Vòng vẽ ---------- */
  let raf = 0, luc0 = 0, mau = nho ? 3 : 6, nhip = 16, dem = 0, baoT = -1;
  const chay = () => (raf ||= !mat && thay && !document.hidden ? requestAnimationFrame(khungHinh) : 0);
  const khungHinh = (luc) => {
    raf = 0;
    const dt = Math.min(0.05, (luc - luc0) / 1000 || 0.016);
    const doi = buoc(luc, dt);
    if (doi || !s.so) {
      canh();
      s.ve(yen() ? 16 : mau);
      if (luc - luc0 < 200) {
        // máy yếu thì bớt mẫu, vẫn chậm thì bớt điểm ảnh
        nhip += ((luc - luc0) - nhip) * 0.12;
        if (++dem > 14) {
          if (nhip > 24 && mau > 2) mau--, (dem = 0);
          else if (nhip > 34 && dpr > 1) (dpr = Math.max(1, dpr * 0.8)), s.co(W, HH, dpr), (dem = 0);
          else if (nhip < 18 && mau < (nho ? 6 : 10)) mau++, (dem = 0);
        }
      }
      if (h.t !== baoT) bao.t((baoT = h.t));
    } else if (s.so < DU) {
      const n = Math.min(mau, DU - s.so);
      // mức Tắt: cộng dồn âm thầm, chỉ đưa ra một lần khi đã mịn
      s.ve(n, !yen() || s.so + n >= DU);
    }
    luc0 = luc;
    if (doi || ve || gan || go > 0 || s.so < DU) chay();
  };

  const doCo = () => {
    const a = lop.getBoundingClientRect(), b = cho.getBoundingClientRect();
    if (!a.width || !b.width) return;
    W = a.width;
    HH = a.height;
    o = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
    const le = nho ? 16 : 0;
    kinhO = [o.y + 8, W - o.x - o.w + le, HH - o.y - o.h + 8, o.x + le];
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((nho ? 1.25e6 : 3.2e6) / (W * HH)));
    s.co(W, HH, dpr);
    svg.setAttribute("viewBox", `0 0 ${W} ${HH}`);
    if (song) (canh(), s.ve(mau), chay());
  };

  doCo();
  canh();
  await s.dich();
  const luc = performance.now();
  s.ve(2);
  const gl = s.r.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // chờ máy vẽ xong thật
  if (performance.now() - luc > 900) {
    // không có card đồ họa, vẽ bằng CPU thì giật: giữ hình tĩnh
    s.bo();
    lop.replaceChildren();
    throw new Error("máy vẽ chậm");
  }

  new ResizeObserver(() => song && doCo()).observe(lop);
  new IntersectionObserver(([e]) => ((thay = e.isIntersecting), thay && song && chay())).observe(lop);
  document.addEventListener("visibilitychange", () => song && chay());
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    mat = true;
    bao.mat();
  });

  const thaoToi = (den, dai, tiep) => {
    ve = yen() ? { den } : { tu: h.t, den, luc: performance.now(), dai, tiep };
    chay();
  };
  return {
    /** Đưa 3D ra thế hình tĩnh. Vẽ sẵn cho mịn rồi mới đổi, nên không thấy nháy. */
    async hien() {
      if (song) return;
      doCo();
      buoc(performance.now(), 0);
      canh();
      const can = yen() ? DU : 28;
      while (s.so < can) {
        s.ve(4, s.so + 4 >= can);
        await new Promise((r) => setTimeout(r));
      }
      song = true;
      bao.hien();
      chay();
    },
    get song() { return song; },
    /** Hé ra một chút rồi khép lại, cho biết là tháo được. */
    he() {
      if (yen() || h.t || ve || d.t) return;
      thaoToi(0.3, 800, () => thaoToi(0, 760));
    },
    doi(ke) {
      if (ke.go !== h.go) Object.assign(h, { goTu: h.goT < 0.5 ? h.goTu : h.go, go: ke.go, goT: 0 });
      if (ke.tang !== h.tang) {
        Object.assign(h, { tu: h.tang, moi: ke.tang > h.tang ? 0 : 1, tang: ke.tang });
        d.H = cao(ke.tang);
      }
      d.ngang = ke.ngang;
      chay();
    },
    /** Tay đang kéo. */
    keo(t) {
      ve = null;
      d.t = kep(t);
      chay();
    },
    /** Buông tay: kéo gần hết thì để nằm rời, chưa hết thì tự ráp lại. */
    buong() {
      if (d.t > 0.96) return thaoToi(1, 200);
      if (d.t > 0) thaoToi(0, 380 + 950 * Math.max(d.t, h.t));
    },
    thao: () => thaoToi(1, 1900),
    rap: () => thaoToi(0, 380 + 1200 * h.t),
    gan(co) {
      gan = { tu: h.g, den: co ? 1 : 0, luc: performance.now() };
      chay();
    },
    /** Đổi chỗ nhìn theo chuột hoặc theo tay cuộn, chỉ ở mức Nhiều. */
    lia(x, y) {
      [d.px, d.py] = muc() === "full" ? [x, y] : [0, 0];
      if (song) chay();
    },
    ve: chay,
    trangThai: () => ({ ...h, so: s.so, mau, dpr, dang: !!raf }),
  };
}
