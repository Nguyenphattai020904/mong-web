// Vân gỗ tính theo khối đặc: mỗi điểm trong thanh gỗ biết mình cách tim cây bao xa.
// Cắt ngang sớ thì tự ra vòng năm, cắt dọc thì tự ra vân núi, vân chạy liền qua cạnh.

/**
 * Thông số từng loại gỗ. sang, dam: màu gỗ sớm và gỗ muộn (sRGB). vong: khoảng cách vòng năm (cm).
 * net: độ rõ của vòng. so: sớ mịn. lo: mạch gỗ lấm tấm. dom: đốm sợi của gỗ dừa. bong: độ bóng.
 */
export const VAN = {
  "cao-su": { sang: "#e8cfa2", dam: "#a9763f", vong: 0.62, net: 0.34, so: 0.3, lo: 0.42, dom: 0, bong: 0.5, lech: 0.12 },
  "dua-lao": { sang: "#b88d5e", dam: "#532f1e", vong: 3, net: 0.05, so: 0.3, lo: 0, dom: 1, bong: 0.55, lech: 0.18 },
  "xoan-dao": { sang: "#b97a55", dam: "#5e2f20", vong: 0.5, net: 0.58, so: 0.42, lo: 0.42, dom: 0, bong: 0.6, lech: 0.16 },
  "oc-cho": { sang: "#74543f", dam: "#2a1a14", vong: 0.5, net: 0.55, so: 0.45, lo: 0.4, dom: 0, bong: 0.6, lech: 0.2 },
};

export const GLSL_GO = /* glsl */ `
uniform sampler2D uNhieu;
uniform vec3 uSang, uDam;
uniform vec4 uGo1; // vong, net, so, lo
uniform vec3 uGo2; // dom, bong, lech

float tn(vec2 p) { return texture2D(uNhieu, p / 256.0).r; }
// nhiễu mượt, không lộ ô
float ts(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return texture2D(uNhieu, (i + f + 0.5) / 256.0, -8.0).g;
}
// như ts nhưng tự nội suy: bộ lọc của máy đồ họa chỉ có 256 nấc, dùng để uốn vòng năm thì lộ răng cưa
float tm(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 q = vec4(texelFetch(uNhieu, i & 255, 0).g, texelFetch(uNhieu, (i + ivec2(1, 0)) & 255, 0).g, texelFetch(uNhieu, (i + ivec2(0, 1)) & 255, 0).g, texelFetch(uNhieu, (i + 1) & 255, 0).g);
  return mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y);
}
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

struct Go { vec3 mau; float nham; };

/** w: (bề mặt, bề dày, dọc sớ), n: hướng mặt trong cùng hệ trục, s: số riêng của món, strip: bề ngang thanh ghép */
Go go(vec3 w, vec3 n, float s, float strip) {
  float vong = uGo1.x, net = uGo1.y, so = uGo1.z, lo = uGo1.w;
  float dom = uGo2.x;
  float moi = 1.0; // đường keo giữa hai thanh ghép
  float lat = h1(s + 3.0) > 0.5 ? 1.0 : -1.0;
  if (strip > 0.0) {
    float k = w.x / strip + 0.5;
    float id = floor(k);
    float px = fwidth(k);
    moi = smoothstep(0.0, max(px, 0.006), abs(fract(k + 0.5) - 0.5));
    w.x = (fract(k) - 0.5) * strip;
    s += id * 5.3 + 1.7;
    lat = mod(id, 2.0) < 0.5 ? 1.0 : -1.0; // xếp úp ngửa xen kẽ cho ván khỏi cong
    w.z += h1(s) * 90.0;
  }
  float a1 = h1(s * 1.7 + 0.3), a2 = h1(s * 2.3 + 1.1), a3 = h1(s * 3.1 + 2.7), a4 = h1(s * 4.7 + 5.9);

  // tim cây nằm ngoài thanh gỗ, hơi xéo nên vòng năm cắt mặt ván thành vân núi
  vec2 tim = vec2((a1 - 0.5) * 5.0 + (a3 - 0.5) * 0.05 * w.z, lat * (2.6 + 5.0 * a2 + 0.035 * (a4 - 0.3) * w.z));
  vec2 d = w.xy - tim;
  float l = w.z;
  float r = length(d);
  float uon = (tm(vec2(l * 0.045 + s * 7.0, d.x * 0.22 + a1 * 31.0)) - 0.5) * 1.5
            + (tm(vec2(l * 0.11 + s * 3.0, d.x * 0.35 + d.y * 0.3 + 57.0)) - 0.5) * 0.3;
  float ring = (r + uon * vong * 1.3) / vong;
  ring += (tm(vec2(ring * 0.55, s * 11.0)) - 0.5) * 1.3; // năm mưa nhiều vòng thưa, năm hạn vòng dày
  float f = fract(ring);
  float px = fwidth(r / vong) + 1e-4;
  float muon = f * f * (0.35 + 0.65 * f) * (1.0 - smoothstep(max(0.8, 0.96 - px), 1.0, f)) * 1.15;
  float dam = 0.45 + 1.1 * ts(vec2(floor(ring) * 1.37 + 9.0, s * 5.0));
  muon = mix(muon * dam, 0.33, smoothstep(0.35, 1.1, px));

  bool dau = abs(n.z) > 0.6; // đầu gỗ
  float ngang = abs(n.x) > 0.6 ? w.y : w.x; // chiều vuông góc sớ trên mặt này
  float doi = s * 17.0 + (abs(n.x) > 0.6 ? 40.0 : 0.0);

  float soi, mach, sang2;
  if (dau) {
    float goc = atan(d.y, d.x);
    float tia = tn(vec2(goc * r * 0.0 + goc * 260.0, r * 1.2 + doi)); // tia gỗ xòe từ tim ra
    soi = 0.5 + (tn(w.xy * 13.0 + doi) - 0.5) * 0.5 + (tia - 0.5) * 0.55;
    mach = smoothstep(0.7, 0.92, tn(w.xy * 9.0 + doi * 1.3)) * 0.9;
    sang2 = 0.0;
  } else {
    float lech = (ts(vec2(l * 0.09, doi)) - 0.5) * 0.35; // sớ hơi lượn
    float c = ngang + lech;
    soi = tn(vec2(l * 0.35 + doi, c * 15.0)) * 0.45 + tn(vec2(l * 0.8 + doi, c * 34.0 + 7.0)) * 0.3 + ts(vec2(l * 0.06 + doi, c * 2.6)) * 0.25;
    float day = tn(vec2(l * 1.5 + doi * 3.0, c * 21.0 + 3.0));
    mach = smoothstep(0.66, 0.95, day) * (0.4 + 0.6 * (1.0 - f));
    sang2 = ts(vec2(l * 0.09 + doi, c * 0.7)) - 0.5; // chỗ sáng chỗ sậm khi sớ đổi chiều
  }

  float t = muon * net * (dau ? 1.5 : 1.0) + (soi - 0.5) * so + mach * lo * 0.55 + 0.12;

  // gỗ dừa không có vòng năm: thân đầy bó sợi nâu sậm, cắt ngang ra chấm, cắt dọc ra vệt
  if (dom > 0.001) {
    float bo;
    if (dau) {
      vec2 q = w.xy * 5.2;
      vec2 o = floor(q);
      float g = 9.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 e = o + vec2(float(i), float(j));
        vec2 rr = vec2(h1(e.x * 1.3 + e.y * 7.7 + s), h1(e.x * 5.1 + e.y * 2.9 + s * 2.0));
        g = min(g, length(q - e - rr) / (0.24 + 0.24 * rr.x));
      }
      bo = 1.0 - smoothstep(0.75, 1.15, g);
    } else {
      float c = ngang + (ts(vec2(l * 0.12, doi)) - 0.5) * 0.3;
      float v1 = tn(vec2(l * 0.42 + doi, c * 8.0));
      float v2 = tn(vec2(l * 0.7 + doi * 2.0, c * 13.0 + 31.0));
      bo = smoothstep(0.55, 0.74, v1) * 0.85 + smoothstep(0.66, 0.86, v2) * 0.55;
    }
    float dac = 0.55 + 0.6 * ts(vec2(w.x * 0.22 + s, l * 0.02)); // gần vỏ thì sợi dày hơn
    t = mix(t, 0.14 + bo * dac * 0.8 + (soi - 0.5) * 0.25, dom);
  }

  vec3 mau = mix(uSang, uDam, clamp(t, 0.0, 1.25));
  mau *= 1.0 + sang2 * 0.13;
  mau *= 1.0 + (h1(s * 9.1) - 0.5) * 2.0 * uGo2.z * 0.55; // mỗi khúc một sắc
  mau = mix(mau, mau * vec3(1.05, 0.97, 0.9), (h1(s * 6.3) - 0.5) * 1.2);
  if (dau) mau = mau * mix(vec3(0.66, 0.58, 0.5), vec3(0.8), dom); // đầu gỗ hút dầu nên sậm hơn
  mau *= mix(0.72, 1.0, moi);
  return Go(mau, dau ? 0.75 : mix(0.62, 0.4, uGo2.y) + mach * 0.15);
}
`;
