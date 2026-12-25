// Bản vẽ kệ bằng SVG, tính từ cùng danh sách món gỗ với hình 3D.
// Dùng cho hàng cỡ hay đóng, tin nhắn đặt, và thế chỗ hình 3D khi máy không chạy được.
// Không dùng thuộc tính style vì CSP chặn, chỉ dùng class và thuộc tính hình.
import { cao, CHAN, LO, matVan, mon, vanDay } from "./ke.mjs";

const so = (n) => +n.toFixed(2);
const hinh = (lop, x0, y0, x1, y1) => `<rect class="${lop}" x="${so(x0)}" y="${so(-y1)}" width="${so(x1 - x0)}" height="${so(y1 - y0)}"/>`;
const vach = (lop, ...p) => `<path class="${lop}" d="${p.map(([x, y], i) => `${i % 2 ? "L" : "M"}${so(x)} ${so(-y)}`).join("")}"/>`;

/** Mặt trước. ghi: có ghi số đo hay không. Trả về { ma, khung: [x, y, rộng, cao] } theo cm. */
export function matTruoc(ke, { ghi = false } = {}) {
  const H = cao(ke.tang), W = ke.ngang / 2, t = vanDay(ke.ngang);
  const list = mon(ke).filter((m) => m.loai !== "chot" && m.loai !== "xa-hong" && !(m.loai === "chan" && m.truoc < 0) && !(m.loai === "nem" && m.truoc < 0));
  const thu = { "xa-lung": 0, mat: 1, chan: 2, nem: 3 };
  list.sort((a, b) => thu[a.loai] - thu[b.loai]);
  let ma = "";
  for (const m of list) {
    if (m.loai === "nem") {
      const [x0, y0, , x1, y1] = m.go[0], v = (y1 - y0) * 0.075, b = m.ben;
      const [trong, ngoai] = b > 0 ? [x0, x1] : [x1, x0];
      ma += `<path class="nem" d="M${so(trong)} ${so(-y1)}L${so(ngoai + (b * v) / 2)} ${so(-y1)}L${so(ngoai - (b * v) / 2)} ${so(-y0)}L${so(trong)} ${so(-y0)}Z"/>`;
      continue;
    }
    // đầu mộng vẽ trước, thân vẽ sau
    for (const h of [...m.go].reverse()) ma += hinh(m.loai === "xa-lung" ? "go sau" : "go", h[0], h[1], h[3], h[4]);
    if (m.loai === "mat") ma += vach("so", [-W + 12, matVan(m.tang) - t * 0.4], [W - 22, matVan(m.tang) - t * 0.4]) + vach("so", [-W + 20, matVan(m.tang) - t * 0.72], [W - 12, matVan(m.tang) - t * 0.72]);
    if (m.loai === "chan") {
      const x = (W - LO - CHAN.day / 2) * m.ben;
      ma += vach("so", [x - 0.5, H - 4], [x - 0.5, H * 0.35]) + vach("so", [x + 0.6, H * 0.6], [x + 0.6, 5]);
    }
  }
  if (!ghi) return { ma: `<g class="ke-ve">${ma}</g>`, khung: [-W - 1, -H - 1, ke.ngang + 2, H + 1.5] };
  const y = -9, x = -W - 9;
  ma += vach("do", [-W, y], [W, y], [-W, y - 2.5], [-W, y + 2.5], [W, y - 2.5], [W, y + 2.5], [x, 0], [x, H], [x - 2.5, 0], [x + 2.5, 0], [x - 2.5, H], [x + 2.5, H]);
  ma += `<text class="so-do" x="0" y="${so(-y + 9)}" text-anchor="middle">ngang ${ke.ngang}</text><text class="so-do" transform="translate(${so(x - 3)} ${so(-H / 2)}) rotate(-90)" text-anchor="middle">cao ${H}</text>`;
  return { ma: `<g class="ke-ve">${ma}</g>`, khung: [-W - 20, -H - 3, ke.ngang + 24, H + 26] };
}

export const svgTruoc = (ke, o) => {
  const { ma, khung } = matTruoc(ke, o);
  return `<svg viewBox="${khung.map(so).join(" ")}" width="${so(khung[2] / 10)}em" height="${so(khung[3] / 10)}em" aria-hidden="true" focusable="false">${ma}</svg>`;
};

/** Cắt đôi một khớp ngay giữa đầu mộng: thấy ván xuyên qua chân và nêm siết bên ngoài. */
export function svgCat() {
  const t = 2.5, xi = 0, xo = CHAN.day, dau = xo + LO; // chân từ xi tới xo, ván nằm bên trái
  const r = (lop, x0, y0, x1, y1) => hinh(lop, x0, y0, x1, y1);
  const nem = `M${xo} -7.1L${so(xo + 1.3 + 0.35)} -7.1L${so(xo + 1.3 - 0.31)} 1.7L${xo} 1.7Z`;
  // vòng năm trên mặt cắt chân, sớ dọc trên ván
  const soVan = [0.5, 1.05, 1.6, 2.1].map((y, i) => `<path class="so" d="M${-17 + i * 1.6} ${so(-y)}C${-9} ${so(-y - 0.18)} ${-3 + i * 0.4} ${so(-y + 0.16)} ${so(dau - 0.5 - i * 0.3)} ${so(-y - 0.05)}"/>`).join("");
  const soChan = [0.55, 1.2, 1.9, 2.6].map((x, i) => `<path class="so" d="M${x} -11.5C${so(x + 0.2)} -8 ${so(x - 0.15)} -5 ${so(x + 0.05)} -2.5M${so(x)} 0C${so(x + 0.12)} 2.5 ${so(x - 0.18)} 4.4 ${so(x + (i % 2 ? 0.1 : -0.05))} 6.6"/>`).join("");
  return `<svg viewBox="-12.5 -12 25 19.2" role="img" aria-label="Mặt cắt một khớp: ván xuyên qua chân, nêm đóng đứng qua đầu mộng ở mặt ngoài chân">
<g class="cat">${r("go chan", xi, t, xo, 13)}${r("go chan", xi, -8, xo, 0)}${soChan}
${r("go", -30, 0, dau, t)}${soVan}
<rect class="ho" x="${so(xo - 0.2)}" y="${-t}" width="1.5" height="${t}"/><path class="nem" d="${nem}"/>
<path class="so" d="M${so(xo + 0.4)} -6.6L${so(xo + 0.4)} 1.2M${so(xo + 0.85)} -6.6L${so(xo + 0.78)} 1.2"/>
<path class="ghi" d="M${so(xi)} ${-t}L${so(xi - 2.2)} -6.2M${so(xo + 1.5)} -5.6L${so(xo + 3.6)} -7.4M${so(xo - 0.1)} -1.2L${so(xo - 1.7)} 3.6M${so(dau - 0.9)} -0.4L${so(dau + 1)} 2.6"/></g>
${[["A", xi - 2.2, -6.2], ["B", xo + 3.6, -7.4], ["C", xo - 1.7, 3.6], ["D", dau + 1, 2.6]].map(([c, x, y]) => `<g class="dau-chu"><circle cx="${so(x)}" cy="${so(y)}" r="0.95"/><text x="${so(x)}" y="${so(y + 0.42)}" text-anchor="middle">${c}</text></g>`).join("")}</svg>`;
}

