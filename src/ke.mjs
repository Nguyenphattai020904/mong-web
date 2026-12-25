// Mọi số đo, món gỗ và giá của chiếc kệ. Hình 3D, bản vẽ, giá và tin nhắn đặt đều đọc từ đây.
// Đơn vị: cm và đồng. Trục x theo bề ngang, y lên trên, z ra phía người xem, gốc ở giữa kệ dưới sàn.

/* ---------- Sửa giá và gỗ ở đây ---------- */

export const GO = [
  { id: "cao-su", ten: "Cao su", khoi: 15_000_000, tom: "Vàng sáng, vân lặng, rẻ nhất", ta: "Vàng nhạt, vân lặng, hợp phòng nhỏ và phòng con nít. Ở chỗ ẩm phải lau dầu mỗi năm một lần." },
  { id: "dua-lao", ten: "Dừa lão", khoi: 22_000_000, tom: "Sớ nâu lốm đốm, gỗ xứ dừa", ta: "Thân dừa già cỡ năm mươi năm, sớ nâu lốm đốm không cây nào giống cây nào. Cứng và nặng tay, lưỡi đục mau cùn nên công cao hơn." },
  { id: "xoan-dao", ten: "Xoan đào", khoi: 27_000_000, tom: "Đỏ nâu, vân núi rõ", ta: "Đỏ nâu, vân núi thấy rõ trên mặt ván. Để lâu gỗ sậm thêm một chút, đều màu hơn lúc mới." },
  { id: "oc-cho", ten: "Óc chó", khoi: 62_000_000, tom: "Nâu sô cô la, gỗ nhập", ta: "Nâu sô cô la, vân uốn, sờ mịn tay. Gỗ nhập nên giá gỗ gấp bốn cao su, còn công đục thì như nhau." },
];
const CONG_MONG = 38_000; // đục một lỗ và cắt một đầu mộng
const CONG_DUA = 1.2; // gỗ dừa mau cùn đục
const CONG_MAT = 160_000; // chà nhám, lau dầu mỗi mét vuông mặt ván, cả hai mặt
const HAO = 1.35; // gỗ mua về cưa bào còn chừng ba phần tư

export const NGANG = { nho: 60, lon: 120, buoc: 5 };
export const TANG = { nho: 2, lon: 6 };
export const MAC_DINH = { ngang: 80, tang: 4, go: "cao-su" };

/* ---------- Kích thước cố định ---------- */

export const SAU = 30;
export const LO = 4.5; // đầu mộng ló ra khỏi chân, tính trong bề ngang
export const CHAN = { day: 3.2, rong: 7 };
export const BUOC = 34; // mặt ván này tới mặt ván kế
const DAU = 12; // mặt ván dưới cùng cách sàn
const NGON = 6; // chân nhô khỏi mặt ván trên cùng
const LUI = 0.6; // ván lùi vào so với chân

export const vanDay = (ngang) => (ngang > 90 ? 3 : 2.5);
export const matVan = (i) => DAU + BUOC * i;
export const cao = (tang) => matVan(tang - 1) + NGON;
export const lotLong = (ngang) => BUOC - vanDay(ngang);
export const goCua = (id) => GO.find((g) => g.id === id) ?? GO.find((g) => g.id === MAC_DINH.go);

/** Đọc lựa chọn từ ngoài vào (thanh địa chỉ, ô nhập), sai thì về số gần nhất có đóng. */
export const chuan = ({ ngang, tang, go } = {}) => {
  const kep = (v, { nho, lon, buoc = 1 }, goc) => {
    const n = Math.round(Number(v) / buoc) * buoc;
    return v === undefined || v === null || v === "" || !Number.isFinite(n) ? goc : Math.min(lon, Math.max(nho, n));
  };
  return { ngang: kep(ngang, NGANG, MAC_DINH.ngang), tang: kep(tang, TANG, MAC_DINH.tang), go: goCua(go).id };
};

/* ---------- Từng món gỗ ---------- */

// Hộp: [x0, y0, z0, x1, y1, z1]
const hop = (x, y, z, dx, dy, dz) => [x - dx, y - dy, z - dz, x + dx, y + dy, z + dz];
const soi = ([a, b, c, d, e, f], ben) => (ben > 0 ? [a, b, c, d, e, f] : [-d, b, c, -a, e, f]);

/**
 * Danh sách món gỗ của một chiếc kệ. Mỗi món: loai, ben (-1 trái, 1 phải), truoc (1 trước, -1 sau), tang,
 * go (các hộp gỗ), khoet (các lỗ), so (trục của sớ gỗ), nem (cạnh vát của nêm).
 */
export function mon({ ngang, tang, H = cao(tang) }) {
  const W = ngang / 2;
  const xo = W - LO; // mặt ngoài chân
  const xi = xo - CHAN.day; // mặt trong chân
  const xc = (xo + xi) / 2;
  const zc = SAU / 2 - CHAN.rong / 2; // giữa chân, tính theo chiều sâu
  const zi = SAU / 2 - CHAN.rong; // mép trong của chân
  const t = vanDay(ngang);
  const list = [];

  const van = Array.from({ length: tang }, (_, i) => matVan(i));
  // Xà hông nằm dưới ván dưới cùng, ván trên cùng, và một ván giữa khi kệ cao.
  const hong = [0, ...(tang > 3 ? [Math.floor(tang / 2)] : []), tang - 1].map((i) => van[i] - t - 1 - 3);
  // Xà lưng giữ cho kệ khỏi xô ngang, chặn đồ rớt ra sau. Cách ván trên đủ chỗ để rút cây nêm lên hết.
  const lung = (tang > 3 ? [tang - 1, 1] : [tang - 1]).map((i) => van[i] - 17.5);

  for (const ben of [-1, 1]) {
    for (const truoc of [1, -1]) {
      const z = zc * truoc;
      const khoet = [
        ...van.map((y) => soi([xi - 1, y - t, z - 1.8, xo + 1, y, z + 1.8], ben)),
        ...hong.flatMap((y) => [
          soi([xc - 0.55, y - 2, Math.min(zi * truoc, (zi + 4.6) * truoc) - (truoc > 0 ? 1 : 0), xc + 0.55, y + 2, Math.max(zi * truoc, (zi + 4.6) * truoc) + (truoc > 0 ? 0 : 1)], ben),
          soi(hop(xc, y, (zi + 2.2) * truoc, 9, 0.45, 0.45), ben),
        ]),
        ...(truoc < 0 ? lung.map((y) => soi(hop(xc, y, z, 9, 2.5, 1), ben)) : []),
      ];
      list.push({ loai: "chan", ben, truoc, so: "y", go: [soi([xi, 0, z - CHAN.rong / 2, xo, H, z + CHAN.rong / 2], ben)], khoet });
    }
    hong.forEach((y, i) =>
      list.push({
        loai: "xa-hong", ben, tang: i, so: "z",
        go: [soi(hop(xc, y, 0, 1.1, 3, zi), ben), soi(hop(xc, y, 0, 0.55, 2, zi + 4.5), ben)],
        khoet: [1, -1].map((s) => soi(hop(xc, y, (zi + 2.2) * s, 9, 0.45, 0.45), ben)),
      }),
    );
    for (const y of hong) for (const truoc of [1, -1]) list.push({ loai: "chot", ben, truoc, so: "x", go: [soi([xi - 0.1, y - 0.45, (zi + 2.2) * truoc - 0.45, xo + 0.3, y + 0.45, (zi + 2.2) * truoc + 0.45], ben)], khoet: [] });
    van.forEach((y, i) => {
      for (const truoc of [1, -1]) list.push({ loai: "nem", ben, truoc, tang: i, so: "y", nem: { x: xo * ben, giua: y - t / 2 }, go: [soi([xo, y - t / 2 - 4.2, zc * truoc - 0.48, xo + 1.3, y - t / 2 + 4.6, zc * truoc + 0.48], ben)], khoet: [] });
    });
    lung.forEach((y, i) => list.push({ loai: "nem", ben, truoc: -1, lung: i, so: "y", nem: { x: xo * ben, giua: y }, go: [soi([xo, y - 5.2, -zc - 0.4, xo + 1.3, y + 5.8, -zc + 0.4], ben)], khoet: [] }));
  }
  van.forEach((y, i) =>
    list.push({
      loai: "mat", tang: i, so: "x",
      go: [[-xi, y - t, -SAU / 2 + LUI, xi, y, SAU / 2 - LUI], ...[1, -1].map((s) => [-W, y - t, zc * s - 1.8, W, y, zc * s + 1.8])],
      khoet: [1, -1].flatMap((ben) => [1, -1].map((s) => soi([xo - 0.2, y - t - 1, zc * s - 0.5, xo + 1.3, y + 1, zc * s + 0.5], ben))),
    }),
  );
  lung.forEach((y, i) =>
    list.push({
      loai: "xa-lung", tang: i, so: "x",
      go: [[-xi, y - 4, -zc - 1, xi, y + 4, -zc + 1], [-W, y - 2.5, -zc - 1, W, y + 2.5, -zc + 1]],
      khoet: [1, -1].map((ben) => soi([xo - 0.2, y - 9, -zc - 0.42, xo + 1.3, y + 9, -zc + 0.42], ben)),
    }),
  );
  return list;
}

export const LOAI = { mat: "mặt kệ", chan: "chân", "xa-hong": "xà hông", "xa-lung": "xà lưng", nem: "nêm", chot: "chốt" };

/** Đếm từng loại món, và số mộng phải đục. */
export function dem(ke) {
  const list = mon(ke);
  const loai = Object.fromEntries(Object.keys(LOAI).map((k) => [k, list.filter((m) => m.loai === k).length]));
  return { loai, tong: list.length, mong: loai.mat * 4 + loai["xa-hong"] * 2 + loai["xa-lung"] * 2 };
}

const the = ([a, b, c, d, e, f]) => (d - a) * (e - b) * (f - c);
/** Mét khối gỗ thành phẩm: tính theo thanh gỗ nguyên trước khi đục lỗ, cắt mộng. */
export const khoiGo = (ke) =>
  mon(ke).reduce((s, m) => {
    const bao = m.go.reduce((o, h) => o.map((v, i) => (i < 3 ? Math.min(v, h[i]) : Math.max(v, h[i]))));
    return s + the(bao);
  }, 0) / 1e6;

const tron = (n) => Math.round(n / 10_000) * 10_000;
/** Giá tạm tính, tách từng khoản để khách thấy tiền đi đâu. */
export function gia(ke) {
  const go = goCua(ke.go);
  const { mong } = dem(ke);
  const mat = (2 * ke.tang * (ke.ngang - 2 * LO) * SAU) / 1e4;
  const tien = tron(khoiGo(ke) * HAO * go.khoi);
  const cong = tron(mong * CONG_MONG * (go.id === "dua-lao" ? CONG_DUA : 1));
  const xong = tron(mat * CONG_MAT);
  return { go: tien, cong, xong, mong, tong: tien + cong + xong };
}
export const giaThapNhat = () => gia({ ngang: NGANG.nho, tang: TANG.nho, go: "cao-su" }).tong;

/* ---------- Chữ ---------- */

const DINH = "\u00a0"; // khoảng trắng không cho xuống dòng, để số không rời đơn vị
export const tienChu = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}${DINH}đ`;
export const soChu = (n) => String(n).replace(".", ",");
export const coChu = (ke) => `ngang ${ke.ngang}, sâu ${SAU}, cao${DINH}${cao(ke.tang)}${DINH}cm`;
export const duong = (ke) => `/?ngang=${ke.ngang}&tang=${ke.tang}&go=${ke.go}`;

/** Tin nhắn gửi xưởng, từng dòng. Khách chưa ghi gì thì bỏ dòng đó. */
export function tinNhan(ke, { ten = "", dt = "", noi = "", dan = "" } = {}, goc = "https://mong.nguyenphattai.id.vn") {
  const g = gia(ke);
  return [
    `Cho mình đặt kệ gỗ ${goCua(ke.go).ten.toLowerCase()}, ${ke.tang} tầng.`,
    `Cỡ: ${coChu(ke)}. Ván dày ${soChu(vanDay(ke.ngang))} cm.`,
    `Giá tạm tính trên web: ${tienChu(g.tong)}.`,
    `Xem lại chiếc kệ này: ${goc}${duong(ke)}`,
    noi.trim() && `Giao tới: ${noi.trim()}`,
    dan.trim() && `Dặn thêm: ${dan.trim()}`,
    [ten.trim(), dt.trim()].filter(Boolean).join(", "),
  ].filter(Boolean);
}

/** Mọi chữ đổi theo lựa chọn. Trang gắn vào chỗ có data-k="tên", HTML dựng sẵn cũng lấy từ đây. */
export function chuKe(ke) {
  const g = gia(ke), d = dem(ke), go = goCua(ke.go);
  return {
    ngang: `${ke.ngang}${DINH}cm`,
    tang: `${ke.tang}${DINH}tầng`,
    go: go.ten.toLowerCase(),
    cao: `${cao(ke.tang)}${DINH}cm`,
    van: `${soChu(vanDay(ke.ngang))}${DINH}cm`,
    lot: `${soChu(lotLong(ke.ngang))}${DINH}cm`,
    "tien-go": tienChu(g.go),
    "tien-cong": tienChu(g.cong),
    "tien-xong": tienChu(g.xong),
    mong: `${g.mong}`,
    mon: `${d.tong}`,
    tong: tienChu(g.tong),
    tom: `${ke.ngang}${DINH}cm, ${ke.tang}${DINH}tầng, ${go.ten.toLowerCase()}`,
    ...Object.fromEntries(GO.map((x) => [`gia-${x.id}`, tienChu(gia({ ...ke, go: x.id }).tong)])),
  };
}
