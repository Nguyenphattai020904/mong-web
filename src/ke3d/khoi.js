// Đổi danh sách món gỗ thành khối cho máy vẽ. Mỗi món là các hộp gỗ trừ đi các lỗ khoét,
// nên lỗ mộng là lỗ thật, đầu mộng là gỗ thật, không phải hình dán.

const AX = { x: 0, y: 1, z: 2 };
const FAR = 99; // cạnh không phải cạnh ngoài

const inside = (b, p) => p[0] > b[0] && p[0] < b[3] && p[1] > b[1] && p[1] < b[4] && p[2] > b[2] && p[2] < b[5];

/** Số riêng của từng món cho vân gỗ: cùng loại, cùng vị trí thì cùng khúc gỗ dù kệ đổi cỡ. */
const seedOf = (m) => 1 + "chan xa-hong xa-lung mat nem chot".split(" ").indexOf(m.loai) * 41 + (m.ben ?? 0) * 7 + (m.truoc ?? 0) * 3 + (m.tang ?? m.lung ?? 0) * 13;

export function dungKhoi(list) {
  const pos = [], nor = [], edge = [], wood = [], info = [], idx = [];
  list.forEach((m, part) => {
    const cuts = [0, 1, 2].map((a) => {
      const v = [...m.go, ...m.khoet].flatMap((b) => [b[a], b[a + 3]]);
      const lo = Math.min(...m.go.map((b) => b[a])), hi = Math.max(...m.go.map((b) => b[a + 3]));
      return [...new Set(v.map((x) => +x.toFixed(4)))].filter((x) => x >= lo - 1e-4 && x <= hi + 1e-4).sort((p, q) => p - q);
    });
    const n = cuts.map((c) => c.length - 1);
    const full = new Uint8Array(n[0] * n[1] * n[2]);
    const at = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < n[0] && j < n[1] && k < n[2] && full[(i * n[1] + j) * n[2] + k];
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
      const p = [i, j, k].map((v, a) => (cuts[a][v] + cuts[a][v + 1]) / 2);
      if (m.go.some((b) => inside(b, p)) && !m.khoet.some((b) => inside(b, p))) full[(i * n[1] + j) * n[2] + k] = 1;
    }
    const L = AX[m.so]; // trục sớ
    // trục bề mặt và bề dày của thanh: ván thì bề mặt là chiều sâu z
    const A = m.so === "x" ? (m.loai === "xa-lung" ? 1 : 2) : m.so === "y" ? 2 : 1;
    const B = 3 - L - A;
    const mid = [0, 1, 2].map((a) => (Math.min(...m.go.map((b) => b[a])) + Math.max(...m.go.map((b) => b[a + 3]))) / 2);
    const seed = seedOf(m);
    const strip = m.loai === "mat" ? 7.4 : 0; // mặt kệ ghép từ bốn thanh

    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
      if (!at(i, j, k)) continue;
      const c = [i, j, k];
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
        const o = [0, 0, 0];
        o[a] = s;
        if (at(i + o[0], j + o[1], k + o[2])) continue;
        const u = (a + 1) % 3, v = (a + 2) % 3;
        const size = [cuts[u][c[u] + 1] - cuts[u][c[u]], cuts[v][c[v] + 1] - cuts[v][c[v]]];
        // từng cạnh của mặt này: 1 là cạnh ngoài (bo sáng), -1 là góc trong (tối), 0 là liền mặt
        const kind = [[u, -1], [u, 1], [v, -1], [v, 1]].map(([ax, d]) => {
          const q = [i, j, k];
          q[ax] += d;
          if (!at(...q)) return 1;
          q[a] += s;
          return at(...q) ? -1 : 0;
        });
        const base = pos.length / 3;
        for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const p = [0, 0, 0];
          p[a] = cuts[a][c[a] + (s > 0 ? 1 : 0)];
          p[u] = cuts[u][c[u] + cu];
          p[v] = cuts[v][c[v] + cv];
          const d = [cu * size[0], (1 - cu) * size[0], cv * size[1], (1 - cv) * size[1]];
          const nn = [0, 0, 0];
          nn[a] = s;
          if (m.nem) {
            // nêm: mặt áp vào chân thì đứng, mặt ngoài vát, trên dày dưới mỏng
            const slope = 0.075;
            if (Math.abs(p[0] - m.nem.x) > 0.5) p[0] += Math.sign(m.nem.x) * (p[1] - m.nem.giua) * slope;
            if (a === 0 && s === Math.sign(m.nem.x)) nn[1] = -slope;
          }
          pos.push(...p);
          nor.push(...nn);
          edge.push(...d.map((x, e) => (kind[e] > 0 ? x : kind[e] < 0 ? -1 - x : FAR)));
          wood.push(p[A] - mid[A], p[B] - mid[B], p[L], seed);
          info.push(part, strip, A * 9 + B * 3 + L);
        }
        const [p, q, r, t] = [base, base + 1, base + 2, base + 3];
        idx.push(...(s > 0 ? [p, q, r, p, r, t] : [p, r, q, p, t, r]));
      }
    }
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), edge: new Float32Array(edge), wood: new Float32Array(wood), info: new Float32Array(info), idx: new Uint32Array(idx), so: list.length };
}

/* ---------- Tháo ráp ---------- */

const em = (t, a, b) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** Khung hông trượt ra bao xa khi tháo hết. */
export const xaRa = (ngang) => 15 + ngang * 0.09;

/**
 * Chỗ của từng món khi tháo tới mức t (0 là ráp xong, 1 là rời hết), theo đúng thứ tự thợ tháo:
 * rút nêm, kéo khung hông ra khỏi đầu mộng, nhổ chốt, tách chân khỏi xà hông.
 */
export function cho(m, t, ngang, out = [0, 0, 0]) {
  const S = xaRa(ngang);
  const ben = m.ben ?? 0;
  const khung = em(t, 0.24, 0.66) * S;
  out[0] = out[1] = out[2] = 0;
  if (m.loai === "nem") {
    const tre = ((m.tang ?? m.lung ?? 0) % 6) * 0.012 + (m.truoc < 0 ? 0.02 : 0);
    out[1] = em(t, tre, 0.16 + tre) * (m.lung === undefined ? 10.5 : 8.2); // lên khỏi lỗ hẳn rồi mới dạt ra, không thì cắt vào đầu mộng
    out[0] = ben * em(t, 0.24, 0.62) * (S + 10);
  } else if (m.loai === "chot") {
    out[0] = ben * (khung + em(t, 0.62, 0.78) * 8);
  } else if (m.loai === "xa-hong") {
    out[0] = ben * khung;
  } else if (m.loai === "chan") {
    out[0] = ben * khung;
    out[2] = m.truoc * em(t, 0.74, 1) * 11;
  }
  return out;
}
