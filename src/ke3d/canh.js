// Cảnh vẽ chiếc kệ bằng three. Đang động thì vẽ ít mẫu cho nhẹ; đứng yên thì cộng dồn thêm mẫu,
// mỗi mẫu một hướng sáng, nên bóng mềm dần và hết răng cưa, rồi ngừng vẽ hẳn.
import {
  AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DepthTexture, HalfFloatType, LessEqualCompare,
  LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoBlending, OneFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry,
  RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { cao, mon, SAU } from "../ke.mjs";
import { GLSL_GO, VAN } from "./go.js";
import { cho, dungKhoi, xaRa } from "./khoi.js";

export const TUONG = -SAU / 2 - 16; // tường sau lưng kệ
const MON = 64; // nhiều nhất từng này món

const VERT_CHO = /* glsl */ `
attribute vec3 info; // món thứ mấy, bề ngang thanh ghép, thứ tự trục
uniform vec3 uCho[${MON}];
`;

const VERT = /* glsl */ `
${VERT_CHO}
attribute vec4 edge;
attribute vec4 wood;
varying vec3 vP, vN, vW;
varying vec4 vE;
flat varying vec3 vI; // số riêng, thanh ghép, trục
void main() {
  vec3 p = position + uCho[int(info.x + 0.5)];
  vP = p; vN = normal; vE = edge; vW = wood.xyz;
  vI = vec3(wood.w, info.y, info.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const SANG = /* glsl */ `
uniform highp sampler2DShadow uBongA, uBongB;
uniform mat4 uMA, uMB;
uniform vec3 uDA, uDB; // hướng đèn chính, hướng trời của mẫu này
uniform float uTexA, uTexB; // một ô bóng rộng mấy cm, một cm là bao nhiêu phần của ảnh bóng
uniform float uThu; // mẫu thứ mấy
float bong(highp sampler2DShadow m, mat4 M, vec3 p, vec3 n, vec3 d, float loang) {
  float ne = clamp(dot(n, d), 0.0, 1.0);
  vec3 q = (M * vec4(p + n * uTexA * (1.2 + 1.6 * (1.0 - ne)), 1.0)).xyz;
  float ngoai = step(0.5, max(abs(q.x - 0.5), abs(q.y - 0.5))); // ngoài tầm đèn thì không có bóng
  // ba điểm quanh chỗ tra, xoay khác nhau ở từng điểm ảnh và từng mẫu, để các bóng cứng tan vào nhau
  float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + uThu * 5.588238, vec2(0.06711056, 0.00583715))));
  float z = clamp(q.z - 0.0004 - loang * 0.0006, 0.0, 1.0), k = loang * uTexB;
  return max(ngoai, (texture(m, vec3(q.xy + vec2(cos(a), sin(a)) * k, z)) + texture(m, vec3(q.xy + vec2(cos(a + 2.0944), sin(a + 2.0944)) * k, z)) + texture(m, vec3(q.xy + vec2(cos(a + 4.1888), sin(a + 4.1888)) * k, z))) / 3.0);
}`;

const FRAG = /* glsl */ `
varying vec3 vP, vN, vW;
varying vec4 vE;
flat varying vec3 vI;
uniform vec3 uMat;
${SANG}
${GLSL_GO}
vec3 troi(vec3 r) { // phòng phản chiếu trên mặt gỗ: cửa sổ bên phải, trần sáng, sàn xanh
  float cua = smoothstep(0.25, 0.5, r.y) * smoothstep(0.95, 0.7, r.y) * smoothstep(-0.15, 0.25, r.x) * smoothstep(-0.2, 0.3, r.z);
  return mix(vec3(0.16, 0.24, 0.22), vec3(0.62, 0.72, 0.7), smoothstep(-0.3, 0.8, r.y)) + cua * vec3(2.6, 2.4, 2.1);
}
void main() {
  vec3 n0 = normalize(vN);
  vec3 a = step(0.5, abs(n0));
  vec3 U = a.zxy, V = a.yzx;
  // cạnh ngoài: vát nhẹ nên bắt sáng, sát mép có đường ráp sậm. góc trong: tối lại
  vec4 x = vec4(vE.x >= 0.0 ? vE.x : 9.0, vE.y >= 0.0 ? vE.y : 9.0, vE.z >= 0.0 ? vE.z : 9.0, vE.w >= 0.0 ? vE.w : 9.0);
  vec4 g = vec4(vE.x < 0.0 ? -1.0 - vE.x : 9.0, vE.y < 0.0 ? -1.0 - vE.y : 9.0, vE.z < 0.0 ? -1.0 - vE.z : 9.0, vE.w < 0.0 ? -1.0 - vE.w : 9.0);
  float bo = 0.16;
  vec4 b = 1.0 - smoothstep(0.0, bo, x);
  vec3 n = normalize(n0 + (U * (b.y - b.x) + V * (b.w - b.z)) * 0.75);
  float mep = min(min(x.x, x.y), min(x.z, x.w));
  float trong = min(min(g.x, g.y), min(g.z, g.w));

  // đổi hướng mặt sang hệ trục của thanh gỗ
  float k = vI.z;
  int A = int(k / 9.0), B = int(mod(k, 9.0) / 3.0), L = int(mod(k, 3.0));
  vec3 nw = vec3(n0[A], n0[B], n0[L]);
  Go gg = go(vW, nw, vI.x, vI.y);

  vec3 e = normalize(uMat - vP);
  float na = max(dot(n, uDA), 0.0), nb = max(dot(n, uDB), 0.0);
  float sa = bong(uBongA, uMA, vP, n0, uDA, 0.25) * step(0.0, dot(n0, uDA));
  float sb = bong(uBongB, uMB, vP, n0, uDB, 0.5) * step(0.0, dot(n0, uDB));
  float ao = mix(0.78, 1.0, smoothstep(0.0, 0.9, trong));
  vec3 anh = vec3(2.55, 2.4, 2.12) * na * sa + vec3(0.92, 0.98, 1.0) * nb * sb * 1.5 + vec3(0.115, 0.11, 0.095) * ao;
  vec3 mau = gg.mau * anh * ao;

  // bóng dầu lau
  vec3 h = normalize(e + uDA);
  float m = gg.nham * gg.nham;
  float nh = max(dot(n, h), 0.0);
  float dd = nh * nh * (m * m - 1.0) + 1.0;
  float D = m * m / (3.14159 * dd * dd);
  float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, e), 0.0), 5.0);
  mau += vec3(2.55, 2.4, 2.12) * D * 0.04 * na * sa * 0.9;
  mau += troi(reflect(-e, n)) * fr * (1.0 - gg.nham) * 0.75 * (0.25 + 0.75 * sb);

  mau *= mix(0.74, 1.0, smoothstep(0.0, 0.03 + fwidth(mep) * 0.8, mep));
  gl_FragColor = vec4(mau, 1.0);
}`;

// Tường và sàn chỉ hiện bóng đổ, màu để CSS lo, nên nền trang và nền 3D luôn là một.
const FRAG_NEN = /* glsl */ `
varying vec3 vP;
uniform vec3 uN;
uniform vec3 uBongMau;
uniform vec2 uE; // sáng trung bình của đèn và trời trên mặt này
${SANG}
void main() {
  float na = max(dot(uN, uDA), 0.0), nb = max(dot(uN, uDB), 0.0);
  float sa = bong(uBongA, uMA, vP, uN, uDA, 0.9), sb = bong(uBongB, uMB, vP, uN, uDB, 5.0);
  float a = (2.4 * na * (1.0 - sa) + 1.5 * nb * (1.0 - sb)) / (2.4 * uE.x + 1.5 * uE.y);
  a = clamp(a * 0.6, 0.0, 1.0);
  gl_FragColor = vec4(uBongMau * a, a);
}`;
const VERT_NEN = `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;

const VERT_MAN = `varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG_CONG = `uniform sampler2D uT; varying vec2 vU; void main() { gl_FragColor = texture2D(uT, vU); }`;
const FRAG_RA = /* glsl */ `
uniform sampler2D uT, uNhieu;
uniform float uSo;
varying vec2 vU;
void main() {
  vec4 c = texture2D(uT, vU) / uSo;
  vec3 m = c.rgb;
  m = m / max(c.a, 1e-4);
  m *= 0.86;
  // cuộn vùng sáng, giữ màu gỗ
  float y = dot(m, vec3(0.2126, 0.7152, 0.0722));
  vec3 rieng = m * (1.0 + m / 6.0) / (1.0 + m * 0.62);
  m = mix(m * (1.0 + y / 6.0) / (1.0 + y * 0.62), rieng, 0.7);
  m = clamp(m, 0.0, 1.0);
  m = mix(m * 12.92, 1.055 * pow(m, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, m));
  float n = (texture2D(uNhieu, gl_FragCoord.xy / 256.0, -8.0).b - 0.5) / 255.0;
  gl_FragColor = vec4((m + n) * c.a, c.a);
}`;

const halton = (i, b) => {
  let f = 1, r = 0;
  for (i++; i > 0; i = Math.floor(i / b)) (f /= b), (r += f * (i % b));
  return r;
};
const lin = (hex) => new Color(hex); // three đổi sRGB sang tuyến tính sẵn

/** Ghép hai bộ thông số gỗ, để đổi gỗ thì màu chuyển dần. */
const tronGo = (a, b, t) => {
  const o = { sang: lin(a.sang).lerp(lin(b.sang), t), dam: lin(a.dam).lerp(lin(b.dam), t) };
  for (const k of ["vong", "net", "so", "lo", "dom", "bong", "lech"]) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};

export function taoCanh(canvas, { giu = false } = {}) {
  const r = new WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: giu });
  r.autoClear = false;
  r.setClearColor(0, 0);
  const nho = Math.min(innerWidth, innerHeight) < 700; // điện thoại
  const coBong = nho ? 1024 : 2048;

  /* nhiễu trắng, nền của mọi vân */
  const px = new Uint8Array(256 * 256 * 4);
  let s = 7;
  for (let i = 0; i < px.length; i++) {
    let t = (s = (s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    px[i] = (t ^ (t >>> 14)) >>> 24;
  }
  const nhieu = new DataTexture(px, 256, 256, RGBAFormat);
  Object.assign(nhieu, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()), needsUpdate: true });

  const bongDo = () => {
    const depthTexture = new DepthTexture(coBong, coBong, UnsignedIntType);
    Object.assign(depthTexture, { compareFunction: LessEqualCompare, minFilter: LinearFilter, magFilter: LinearFilter });
    return new WebGLRenderTarget(coBong, coBong, { depthTexture, generateMipmaps: false });
  };
  const [bA, bB] = [bongDo(), bongDo()];
  const anh = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: true });
  const mau = anh();
  const cong = new WebGLRenderTarget(4, 4, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });

  const uCho = Array.from({ length: MON }, () => new Vector3());
  const chung = { uBongA: { value: bA.depthTexture }, uBongB: { value: bB.depthTexture }, uMA: { value: new Matrix4() }, uMB: { value: new Matrix4() }, uDA: { value: new Vector3() }, uDB: { value: new Vector3() }, uTexA: { value: 0.1 }, uTexB: { value: 0.01 }, uThu: { value: 0 } };
  const go = { uSang: { value: new Color() }, uDam: { value: new Color() }, uGo1: { value: null }, uGo2: { value: null }, uNhieu: { value: nhieu } };
  const matGo = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...chung, ...go, uCho: { value: uCho }, uMat: { value: new Vector3() } }, blending: NoBlending });
  const matSau = new ShaderMaterial({ vertexShader: `${VERT_CHO} void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position + uCho[int(info.x + 0.5)], 1.0); }`, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", uniforms: { uCho: { value: uCho } }, blending: NoBlending });
  const matNen = (n) => new ShaderMaterial({ vertexShader: VERT_NEN, fragmentShader: FRAG_NEN, uniforms: { ...chung, uN: { value: n }, uE: { value: new Vector2(1, 0.5) }, uBongMau: { value: lin("#0d3a35") } }, blending: NoBlending });

  const canh = new Scene(), canhSau = new Scene();
  const ke = new Mesh(new BufferGeometry(), matGo);
  const keSau = new Mesh(ke.geometry, matSau);
  ke.frustumCulled = keSau.frustumCulled = false;
  canh.add(ke);
  canhSau.add(keSau);
  const mat = (n, w, h, dat) => {
    const g = new PlaneGeometry(w, h);
    dat(g);
    const m = new Mesh(g, matNen(n));
    m.frustumCulled = false;
    canh.add(m);
    return m;
  };
  const BASE = new Vector3(0.76, 1.0, 0.46).normalize(); // đèn chính: cửa sổ phía trước, bên phải, trên cao
  const san = mat(new Vector3(0, 1, 0), 3000, 1500, (g) => g.rotateX(-Math.PI / 2).translate(0, 0, TUONG + 750));
  const tuong = mat(new Vector3(0, 0, 1), 3000, 1500, (g) => g.translate(0, 750, TUONG));
  san.material.uniforms.uE.value.set(BASE.y, 0.5);
  tuong.material.uniforms.uE.value.set(BASE.z, 0.5);

  const man = new PlaneGeometry(2, 2);
  const canhMan = (frag, uniforms, blend) => {
    const c = new Scene();
    const m = new Mesh(man, new ShaderMaterial({ vertexShader: VERT_MAN, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...blend }));
    m.frustumCulled = false;
    c.add(m);
    return c;
  };
  const camMan = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const themVao = canhMan(FRAG_CONG, { uT: { value: mau.texture } }, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, transparent: true });
  const uSo = { value: 1 };
  const inRa = canhMan(FRAG_RA, { uT: { value: cong.texture }, uSo, uNhieu: { value: nhieu } }, { blending: NoBlending });

  const cam = new PerspectiveCamera();
  cam.matrixAutoUpdate = false;
  const den = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const NUA = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  let list = [], ngang = 80, tang = 4;
  const cua = { x0: -100, x1: 100, y0: -20, y1: 160, z: SAU / 2 };
  const tam = new Vector3(), v = new Vector3(), up = new Vector3(0, 1, 0), t1 = new Vector3(), t2 = new Vector3();
  let R = 100, so = 0, W = 0, H = 0;

  /** Đặt đèn ở hướng d, vẽ độ sâu vào rt. */
  const chieu = (d, rt, M, uD) => {
    den.position.copy(tam).addScaledVector(d, R * 1.05);
    den.up.copy(Math.abs(d.y) > 0.95 ? t1.set(0, 0, 1) : up);
    den.lookAt(tam);
    den.left = den.bottom = -R;
    den.right = den.top = R;
    den.near = 0;
    den.far = R * 2.1;
    den.updateProjectionMatrix();
    den.updateMatrixWorld();
    M.value.copy(NUA).multiply(den.projectionMatrix).multiply(den.matrixWorldInverse);
    uD.value.copy(d);
    r.setRenderTarget(rt);
    r.clear(true, true, false);
    r.render(canhSau, den);
  };

  const dA = new Vector3(), dB = new Vector3();
  const mauThu = (i) => {
    chung.uThu.value = i;
    // đèn chính là một ô cửa rộng: xê dịch hướng trong ô đó
    const a = halton(i, 2) * Math.PI * 2, q = Math.sqrt(halton(i, 3)) * 0.17;
    t1.crossVectors(BASE, up).normalize();
    t2.crossVectors(BASE, t1);
    dA.copy(BASE).addScaledVector(t1, Math.cos(a) * q).addScaledVector(t2, Math.sin(a) * q).normalize();
    // trời: nửa cầu phía trên và phía trước, vì sau lưng là tường
    const z = halton(i, 5), p = halton(i, 7) * Math.PI * 2, sr = Math.sqrt(1 - z * z);
    v.set(0, 0.62, 0.78);
    t1.set(1, 0, 0);
    t2.crossVectors(v, t1);
    dB.copy(v).multiplyScalar(z).addScaledVector(t1, Math.cos(p) * sr).addScaledVector(t2, Math.sin(p) * sr).normalize();
    chieu(dA, bA, chung.uMA, chung.uDA);
    chieu(dB, bB, chung.uMB, chung.uDB);
    // xê dịch dưới một điểm ảnh để khử răng cưa
    const jx = i ? halton(i, 11) - 0.5 : 0, jy = i ? halton(i, 13) - 0.5 : 0;
    const near = 5, kk = near / (cam.position.z - cua.z);
    const ox = (jx * (cua.x1 - cua.x0)) / W, oy = (jy * (cua.y1 - cua.y0)) / H;
    cam.projectionMatrix.makePerspective((cua.x0 + ox - cam.position.x) * kk, (cua.x1 + ox - cam.position.x) * kk, (cua.y1 + oy - cam.position.y) * kk, (cua.y0 + oy - cam.position.y) * kk, near, 2500, cam.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.matrix.makeTranslation(cam.position.x, cam.position.y, cam.position.z);
    cam.updateMatrixWorld(true);
    matGo.uniforms.uMat.value.copy(cam.position);
    r.setRenderTarget(mau);
    r.clear(true, true, false);
    r.render(canh, cam);
    r.setRenderTarget(cong);
    if (!i) r.clear(true, false, false);
    r.render(themVao, camMan);
  };

  return {
    r,
    get so() { return so; },
    get list() { return list; },
    cho: (i) => uCho[i],
    /** Đổi cỡ kệ: dựng lại khối. Có thể đưa danh sách món riêng, để chụp một món lẻ. */
    dung(ke2, rieng) {
      ({ ngang, tang } = ke2);
      list = rieng ?? mon(ke2);
      const k = dungKhoi(list);
      const g = new BufferGeometry();
      for (const [ten, arr, n] of [["position", k.pos, 3], ["normal", k.nor, 3], ["edge", k.edge, 4], ["wood", k.wood, 4], ["info", k.info, 3]]) g.setAttribute(ten, new BufferAttribute(arr, n));
      g.setIndex(new BufferAttribute(k.idx, 1));
      ke.geometry.dispose();
      ke.geometry = keSau.geometry = g;
      so = 0;
      return k.idx.length / 3;
    },
    /** Màu gỗ, có thể đang chuyển dở từ a sang b. */
    go(a, b = a, t = 1) {
      const g = tronGo(VAN[a], VAN[b], t);
      go.uSang.value.copy(g.sang);
      go.uDam.value.copy(g.dam);
      matGo.uniforms.uGo1.value = [g.vong, g.net, g.so, g.lo];
      matGo.uniforms.uGo2.value = [g.dom, g.bong, g.lech];
      so = 0;
    },
    /** Tháo tới mức t. them(i, m, vec) cho phép đẩy riêng từng món. */
    thao(t, them) {
      list.forEach((m, i) => {
        const [x, y, z] = cho(m, t, ngang);
        uCho[i].set(x, y, z);
        them?.(i, m, uCho[i]);
      });
      so = 0;
    },
    /**
     * Máy ảnh nhìn thẳng vào tường, ống kính dời ngang: cạnh ngang vẫn ngang, cạnh đứng vẫn đứng,
     * nên bề ngang và chiều cao trên hình đúng tỉ lệ để ghi số đo.
     * mat: chỗ đứng [x, y, z]; o: khung [x0, y0, x1, y1] ở mặt trước kệ, vừa khít cả khung vẽ.
     */
    nhin(mat2, o, vung) {
      cam.position.set(...mat2);
      [cua.x0, cua.y0, cua.x1, cua.y1] = o;
      const S = xaRa(ngang) + 9;
      if (vung) (tam.set(...vung.tam), (R = vung.R));
      else (tam.set(0, cao(tang) / 2, 0), (R = Math.hypot(ngang / 2 + S, cao(tang) / 2 + 4, SAU / 2 + 12)));
      chung.uTexA.value = (R * 2) / coBong;
      chung.uTexB.value = 0.5 / R;
      so = 0;
    },
    /** Điểm trong cảnh ra điểm ảnh CSS. */
    chieu2(x, y, z, w, h) {
      const k = (cam.position.z - cua.z) / (cam.position.z - z);
      const X = cam.position.x + (x - cam.position.x) * k, Y = cam.position.y + (y - cam.position.y) * k;
      return [((X - cua.x0) / (cua.x1 - cua.x0)) * w, ((cua.y1 - Y) / (cua.y1 - cua.y0)) * h];
    },
    co(w, h, dpr) {
      r.setPixelRatio(dpr);
      r.setSize(w, h, false);
      W = Math.round(w * dpr);
      H = Math.round(h * dpr);
      mau.setSize(W, H);
      cong.setSize(W, H);
      so = 0;
    },
    /** Vẽ thêm n mẫu, rồi đưa ra màn hình trừ khi bảo giấu. */
    ve(n, hien = true) {
      for (let i = 0; i < n; i++) mauThu(so++);
      if (!hien) return;
      uSo.value = so;
      r.setRenderTarget(null);
      r.clear(true, false, false);
      r.render(inRa, camMan);
    },
    /** Cất tường, để chụp món gỗ nằm trên bàn. */
    khongTuong: () => (tuong.visible = false),
    /** Ép máy đồ họa dịch shader trước, không khựng lúc hiện. */
    dich: () => Promise.all([r.compileAsync(canh, cam), r.compileAsync(canhSau, den)]),
    bo() {
      r.dispose();
      for (const x of [bA, bB, mau, cong, nhieu, ke.geometry]) x.dispose();
    },
  };
}
