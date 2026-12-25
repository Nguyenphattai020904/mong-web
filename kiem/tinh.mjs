// Thử phần tính toán, không cần trình duyệt: giá, số đo, và mộng có thật sự lọt lỗ hay không.
// Chạy cho mọi cỡ có bán: 13 bề ngang x 5 số tầng x 4 loại gỗ.
import fs from "node:fs";
import { cao, chuan, chuKe, coChu, dem, gia, giaThapNhat, GO, khoiGo, LO, lotLong, MAC_DINH, matVan, mon, NGANG, SAU, TANG, tinNhan, vanDay } from "../src/ke.mjs";
import { cho } from "../src/ke3d/khoi.js";
import { doTinh, khung } from "../src/ke3d/khung.js";
import { CO } from "../src/xuong.mjs";

export default function (thu) {
  const ngangs = [], tangs = [];
  for (let n = NGANG.nho; n <= NGANG.lon; n += NGANG.buoc) ngangs.push(n);
  for (let n = TANG.nho; n <= TANG.lon; n++) tangs.push(n);
  const co = ngangs.flatMap((ngang) => tangs.map((tang) => ({ ngang, tang })));
  const sai = (f) => co.map((k) => [k, f(k)]).filter(([, v]) => v).map(([k, v]) => `${k.ngang}x${k.tang}: ${v}`);
  const het = (ten, ds) => thu(ten, !ds.length, ds.slice(0, 4).join("; "));

  /* ---------- Giá: tính lại bằng tay theo bảng cắt gỗ, không dùng mon() ---------- */
  const tron = (n) => Math.round(n / 1e4) * 1e4;
  const DON = { "cao-su": 15e6, "dua-lao": 22e6, "xoan-dao": 27e6, "oc-cho": 62e6 };
  const tay = ({ ngang, tang, go }) => {
    const t = ngang > 90 ? 3 : 2.5, H = 12 + 34 * (tang - 1) + 6;
    const hong = tang > 3 ? 3 : 2, lung = tang > 3 ? 2 : 1;
    const cm3 =
      4 * 3.2 * 7 * H + // bốn chân
      tang * ngang * t * 28.8 + // mặt kệ, tính cả đầu mộng
      hong * 2 * 2.2 * 6 * 25 + // xà hông
      lung * ngang * 2 * 8 + // xà lưng
      (tang * 4) * 1.3 * 8.8 * 0.96 + lung * 2 * 1.3 * 11 * 0.8 + // nêm
      hong * 4 * 3.6 * 0.9 * 0.9; // chốt
    const mong = tang * 4 + hong * 4 + lung * 2;
    return { mong, tong: tron((cm3 / 1e6) * 1.35 * DON[go]) + tron(mong * 38000 * (go === "dua-lao" ? 1.2 : 1)) + tron(((2 * tang * (ngang - 9) * 30) / 1e4) * 160000) };
  };
  het("giá đúng bằng bảng cắt gỗ tính tay, cả 260 cỡ", GO.flatMap((g) => sai((k) => { const a = gia({ ...k, go: g.id }), b = tay({ ...k, go: g.id }); return a.tong === b.tong && a.mong === b.mong ? "" : `${g.id} trang ${a.tong}, tay ${b.tong}, mộng ${a.mong}/${b.mong}`; })));
  het("ba khoản cộng lại đúng bằng tạm tính, không khoản nào bằng 0", GO.flatMap((g) => sai((k) => { const a = gia({ ...k, go: g.id }); return a.go + a.cong + a.xong === a.tong && Math.min(a.go, a.cong, a.xong) > 0 ? "" : JSON.stringify(a); })));
  het("dài hơn hay thêm tầng thì giá không giảm", GO.flatMap((g) => sai((k) => { const p = (o) => gia({ ...k, go: g.id, ...o }).tong; return (k.ngang < 120 && p({ ngang: k.ngang + 5 }) < p()) || (k.tang < 6 && p({ tang: k.tang + 1 }) <= p()) ? "giảm" : ""; })));
  const re = Math.min(...co.flatMap((k) => GO.map((g) => gia({ ...k, go: g.id }).tong)));
  thu(`giá "từ" trên trang là giá thấp nhất thật (${re.toLocaleString("vi")} đ)`, re === giaThapNhat());
  thu("lời tả óc chó: giá gỗ gấp bốn cao su, công đục bằng nhau", Math.abs(DON["oc-cho"] / DON["cao-su"] - 4) < 0.25 && gia({ ...MAC_DINH, go: "oc-cho" }).cong === gia(MAC_DINH).cong);

  /* ---------- Số đo khớp khối gỗ ---------- */
  het("số đo ghi trên trang bằng đúng khối gỗ dựng ra", sai((k) => {
    const h = mon(k).filter((m) => m.loai !== "nem").flatMap((m) => m.go);
    const [x, y, z] = [0, 1, 2].map((a) => Math.max(...h.map((b) => b[a + 3])) - Math.min(...h.map((b) => b[a])));
    const eq = (a, b) => Math.abs(a - b) < 1e-6;
    return eq(x, k.ngang) && eq(y, cao(k.tang)) && eq(z, SAU) ? "" : `${x} ${y} ${z}`;
  }));
  het("số món trên trang bằng số khối dựng ra", sai((k) => (dem(k).tong === mon(k).length && +chuKe({ ...k, go: "cao-su" }).mon === mon(k).length ? "" : "lệch")));
  thu("lời tả đúng số: A4 lọt tầng, tầng trên cùng 1 mét 82, ván dày, đầu mộng 4,5 cm", lotLong(80) > 29.7 && matVan(5) === 182 && vanDay(90) === 2.5 && vanDay(95) === 3 && LO === 4.5);
  thu("năm cỡ hay đóng đều nằm trong tầm đóng được", CO.every((c) => JSON.stringify(chuan(c.ke)) === JSON.stringify(c.ke)));

  /* ---------- Mộng và lỗ ---------- */
  const giao = (a, b) => [0, 1, 2].map((i) => Math.max(a[i], b[i])).concat([3, 4, 5].map((i) => Math.min(a[i], b[i])));
  const day = (b, e = 1e-6) => b[3] - b[0] > e && b[4] - b[1] > e && b[5] - b[2] > e;
  const doi = (b, d) => b.map((v, i) => v + d[i % 3]);
  /** Phần gỗ thật chồng lên nhau của hai món (cm khối), sau khi trừ lỗ khoét. */
  const chong = (a, b, da, db) => {
    let lon = 0;
    for (const p of a.go) for (const q of b.go) {
      const I = giao(doi(p, da), doi(q, db));
      if (!day(I)) continue;
      const lo = [...a.khoet.map((k) => doi(k, da)), ...b.khoet.map((k) => doi(k, db))].map((k) => giao(k, I)).filter((k) => day(k));
      const c = [0, 1, 2].map((i) => [...new Set([I[i], I[i + 3], ...lo.flatMap((k) => [k[i], k[i + 3]])])].sort((x, y) => x - y));
      let v = 0;
      for (let i = 1; i < c[0].length; i++) for (let j = 1; j < c[1].length; j++) for (let k = 1; k < c[2].length; k++) {
        const g = [(c[0][i] + c[0][i - 1]) / 2, (c[1][j] + c[1][j - 1]) / 2, (c[2][k] + c[2][k - 1]) / 2];
        if (!lo.some((l) => g.every((x, a) => x > l[a] && x < l[a + 3]))) v += (c[0][i] - c[0][i - 1]) * (c[1][j] - c[1][j - 1]) * (c[2][k] - c[2][k - 1]);
      }
      lon = Math.max(lon, v);
    }
    return lon;
  };
  const dung = (k, t) => {
    const l = mon(k), d = l.map((m) => cho(m, t, k.ngang, [0, 0, 0]).slice());
    const bao = l.map((m, i) => doi(m.go.reduce((o, h) => o.map((v, a) => (a < 3 ? Math.min(v, h[a]) : Math.max(v, h[a])))), d[i]));
    let xau = "";
    for (let i = 0; i < l.length && !xau; i++) for (let j = i + 1; j < l.length; j++) {
      if (!day(giao(bao[i], bao[j]))) continue;
      const v = chong(l[i], l[j], d[i], d[j]);
      if (v > 0.02) { xau = `t=${t} ${l[i].loai} ${l[j].loai} chồng ${v.toFixed(2)} cm3`; break; }
    }
    return xau;
  };
  het("ráp kín: không món nào lấn vào món nào", sai((k) => dung(k, 0)));
  const vai = [{ ngang: 60, tang: 2 }, { ngang: 80, tang: 4 }, { ngang: 95, tang: 5 }, { ngang: 120, tang: 6 }];
  const duong = vai.flatMap((k) => Array.from({ length: 51 }, (_, i) => dung(k, i / 50)).filter(Boolean).slice(0, 2).map((v) => `${k.ngang}x${k.tang} ${v}`));
  het("tháo từ đầu tới cuối: không món nào đi xuyên qua gỗ của món khác (51 nấc, 4 cỡ)", duong);
  het("đầu mộng mặt kệ ăn hết bề dày chân rồi ló ra 4,5 cm, đủ bốn góc mỗi tầng", sai((k) => {
    const l = mon(k), chan = l.filter((m) => m.loai === "chan");
    for (const m of l.filter((x) => x.loai === "mat")) {
      const an = m.go.slice(1).flatMap((h) => chan.map((c) => giao(h, c.go[0]))).filter((b) => day(b));
      if (an.length !== 4 || an.some((b) => Math.abs(b[3] - b[0] - 3.2) > 1e-6)) return `${an.length} góc`;
      if (Math.abs(m.go[1][3] - Math.max(...chan.map((c) => c.go[0][3])) - LO) > 1e-6) return "ló sai";
    }
  }));
  het("rời hết: mọi món đều hở nhau", sai((k) => {
    const l = mon(k), b = l.map((m) => { const d = cho(m, 1, k.ngang, [0, 0, 0]); return doi(m.go.reduce((o, h) => o.map((v, a) => (a < 3 ? Math.min(v, h[a]) : Math.max(v, h[a])))), d); });
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (day(giao(b[i], b[j])) && !(l[i].loai === "mat" && l[j].loai === "xa-lung")) return `${l[i].loai} ${l[j].loai}`;
  }));

  /* ---------- Chữ và lựa chọn ---------- */
  const go = (o) => JSON.stringify(chuan(o));
  thu("lựa chọn sai thì về số gần nhất có đóng", go({ ngang: "999", tang: "0", go: "sat" }) === go({ ngang: 120, tang: 2, go: "cao-su" }) && go({ ngang: "83", tang: "abc" }) === go({ ngang: 85, tang: 4 }) && go({ ngang: null, tang: "" }) === go(MAC_DINH) && go({ ngang: "-5", tang: "1e9", go: "__proto__" }) === go({ ngang: 60, tang: 6 }));
  const tin = tinNhan({ ngang: 95, tang: 5, go: "dua-lao" }, { ten: " Lan ", dt: "0900 000 111", noi: "Mỏ Cày", dan: "" }).join("\n");
  thu("tin nhắn có đủ gỗ, tầng, cỡ, giá, link, chỗ giao, tên và số", ["dừa lão, 5 tầng", coChu({ ngang: 95, tang: 5 }), "cao\u00a0154", chuKe({ ngang: 95, tang: 5, go: "dua-lao" }).tong, "/?ngang=95&tang=5&go=dua-lao", "Giao tới: Mỏ Cày", "Lan, 0900 000 111"].every((x) => tin.includes(x)) && !tin.includes("Dặn thêm"), tin);

  /* ---------- Hình tĩnh và 3D dùng chung một khung nhìn ---------- */
  const css = fs.readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const k = khung(MAC_DINH), v = doTinh(MAC_DINH), n1 = (x) => +x.toFixed(1);
  thu("con số khung nhìn chép trong CSS còn khớp khung.js", css.includes(`min(100cqw / ${k.w}, 100cqh / ${k.h})`) && [[v.ngang, 1], [v.cao, 2], [v.sau, 3]].every(([p, i]) => css.includes(`.do-tinh span:nth-of-type(${i}) { --x: ${n1(p[0] - v.w / 2)}; --y: ${n1(v.h - p[1])};`)), JSON.stringify(v));
}
