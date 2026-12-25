// Khung nhìn: máy ảnh đứng đâu, lấy hình rộng cỡ nào. Trang và công cụ chụp hình tĩnh dùng chung,
// nên hình tĩnh và 3D trùng khít nhau.
import { cao, LO, matVan, SAU, vanDay } from "../ke.mjs";
import { xaRa } from "./khoi.js";

export const LE = { trai: 24, phai: 26, tren: 4, duoi: 14 }; // chừa chỗ ghi số đo, cm
const XA = 235;
const TRUOC = SAU / 2;
const em = (t) => t * t * (3 - 2 * t);
const lai = (a, b, t) => a + (b - a) * t;

/**
 * Vùng cần thấy: tâm x, đáy y, rộng, cao (cm, ở mặt trước kệ), chỗ đứng máy ảnh và vùng rọi đèn.
 * t: mức tháo, g: 0 là cả kệ, 1 là nhìn gần một khớp. H: chiều cao đang chuyển dở.
 */
export function khung({ ngang, tang, H = cao(tang) }, t = 0, g = 0) {
  const S = xaRa(ngang) * em(Math.min(1, t / 0.75));
  const w0 = Math.max(ngang, ngang * 0.6 + 40), h0 = Math.max(H, H * 0.6 + 55); // kệ nhỏ thì vẫn trông nhỏ
  const w = w0 + LE.trai + LE.phai + S * 2.1 * (1 - 0.35 * (w0 - ngang) / 40) , h = h0 + LE.tren + LE.duoi + em(t) * 6;
  const ca = { x: (LE.phai - LE.trai) / 2 + S * 0.1, y: -LE.duoi, w, h, mat: [ngang / 2 + 95, 138, TRUOC + XA], vung: { tam: [0, H / 2, -4], R: Math.hypot(ngang / 2 + 6 + S * 1.5, H / 2 + 5, SAU / 2 + 6 + 12 * t) } };
  if (g <= 0) return ca;
  const gan = khungGan({ ngang, tang }, t);
  const k = em(g);
  const nho = Math.exp(lai(Math.log(ca.w), Math.log(gan.w), k)) / ca.w; // thu phóng đều tay
  const u = ca.w === gan.w ? k : (ca.w * nho - ca.w) / (gan.w - ca.w);
  const o = {};
  for (const f of ["x", "y", "w", "h"]) o[f] = lai(ca[f], gan[f], u);
  o.mat = ca.mat.map((v, i) => lai(v, gan.mat[i], u));
  o.vung = { tam: ca.vung.tam.map((v, i) => lai(v, gan.vung.tam[i], u)), R: lai(ca.vung.R, gan.vung.R, u) };
  return o;
}

/** Tầng có khớp ngang tầm mắt, để nhìn gần. */
export const tangGan = (tang) => (tang > 3 ? Math.floor(tang / 2) : tang - 1);

export function khungGan({ ngang, tang }, t = 0) {
  const S = xaRa(ngang) * em(Math.min(1, t / 0.75));
  const y = matVan(tangGan(tang)) - vanDay(ngang) / 2;
  const x = ngang / 2 - LO + 2 + S * 0.55;
  const r = 14 + S * 0.62 + 5 * t;
  return { x, y: y - r, w: r * 2, h: r * 2, mat: [x + 74, y + 40, TRUOC + 100], vung: { tam: [x, y, 0], R: r * 2 + 14 } };
}

/** Các vạch số đo. p(x, y, z) đổi một điểm ở kệ ra chỗ trên hình. Trả về đường vạch và chỗ đặt ba con số. */
export function vachDo({ ngang, H }, p) {
  const w = ngang / 2, z = TRUOC;
  const xc = -w - 10, xs = w + 7;
  const a = p(-w, 0, z + 9), b = p(w, 0, z + 9), c = p(xc, 0, z), e = p(xc, H, z), f = p(xs, 0, z), g = p(xs, 0, -z);
  const doan = [
    [a, b], [p(-w, 0, z + 1), p(-w, 0, z + 11)], [p(w, 0, z + 1), p(w, 0, z + 11)],
    [c, e], [p(-w + 3, 0, z), p(xc - 2, 0, z)], [p(-w + 3, H, z), p(xc - 2, H, z)],
    [f, g], [p(w - 3, 0, z), p(xs + 2, 0, z)], [p(w - 3, 0, -z), p(xs + 2, 0, -z)],
  ];
  return {
    d: doan.map(([m, n]) => `M${m.map((v) => v.toFixed(1)).join(" ")}L${n.map((v) => v.toFixed(1)).join(" ")}`).join(""),
    ngang: [(a[0] + b[0]) / 2, a[1]],
    cao: [c[0], c[1] + (e[1] - c[1]) * 0.56],
    sau: [(f[0] + g[0]) / 2, (f[1] + g[1]) / 2],
  };
}

/** Số đo cho hình tĩnh, tính sẵn lúc dựng trang: chiếu từ chỗ máy ảnh lên mặt trước kệ, đơn vị cm, gốc ở góc trên trái khung. */
export function doTinh(ke) {
  const k = khung(ke);
  const [mx, my, mz] = k.mat;
  return {
    w: k.w,
    h: k.h,
    ...vachDo({ ngang: ke.ngang, H: cao(ke.tang) }, (x, y, z) => {
      const s = (mz - TRUOC) / (mz - z);
      return [mx + (x - mx) * s - (k.x - k.w / 2), k.y + k.h - (my + (y - my) * s)];
    }),
  };
}

/** Đặt vùng cần thấy vào một ô trên khung vẽ: vừa khít, sát đáy, giữa theo bề ngang. Trả về khung [x0, y0, x1, y1] và số px mỗi cm. */
export function datKhung(v, o, W, H) {
  const k = Math.min(o.w / v.w, o.h / v.h);
  const x0 = v.x - (o.x + o.w / 2) / k;
  const day = v.y - ((o.h - v.h * k) / 2 / k) * (o.giua ?? 0); // giua: 1 thì canh giữa theo chiều đứng
  const y1 = day + (o.y + o.h) / k;
  return { k, cua: [x0, y1 - H / k, x0 + W / k, y1] };
}
