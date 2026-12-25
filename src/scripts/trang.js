// Phần bấm của trang: phiếu chọn cỡ, số và giá, thanh tháo ráp, tải 3D, tin nhắn đặt.
import { svgTruoc } from "../banve.mjs";
import { chuKe, dem, tinNhan } from "../ke.mjs";
import { chon, dang, khiDoi, muc } from "./kho.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const hero = $("[data-hero]");
const phieu = $("[data-phieu]");
const ghi = (e, chu) => e.textContent !== chu && (e.textContent = chu);

/* ---------- Phiếu chọn cỡ ---------- */

const { ngang, tang, go } = phieu.elements;
phieu.addEventListener("input", () => chon({ ngang: ngang.value, tang: tang.value, go: go.value }));
phieu.addEventListener("submit", (e) => e.preventDefault());
for (const a of $$("[data-chon]"))
  a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    chon(JSON.parse(a.dataset.chon));
    $("#ke").scrollIntoView({ behavior: muc() === "off" ? "auto" : "smooth" });
    ngang.focus({ preventScroll: true });
  });

/* ---------- Tin nhắn đặt ---------- */

const dat = $("[data-dat]");
const doc = () => Object.fromEntries(["ten", "dt", "noi", "dan"].map((k) => [k, dat.elements[k].value]));
function tin() {
  const p = tinNhan(dang(), doc()).map((d) => Object.assign(document.createElement("p"), { textContent: d }));
  for (const e of $$("[data-tin]")) e.replaceChildren(...p.map((x) => x.cloneNode(true)));
}
const loi = {
  ten: (v) => (v.trim() ? "" : "Cho xưởng xin tên để gọi cho đúng."),
  dt: (v) => (/^0\d{9}$/.test(v.replace(/[\s.-]/g, "").replace(/^\+84/, "0")) ? "" : "Số điện thoại có 10 số, bắt đầu bằng số 0."),
};
const soat = (k) => {
  const e = dat.elements[k], chu = loi[k](e.value);
  ghi($(`#loi-${k}`), chu);
  e.setAttribute("aria-invalid", chu ? "true" : "false");
  return !chu;
};
const xong = $("[data-xong]");
dat.addEventListener("input", (e) => {
  if (e.target.getAttribute("aria-invalid") === "true") soat(e.target.name);
  tin();
});
dat.addEventListener("submit", (e) => {
  e.preventDefault();
  const sai = Object.keys(loi).filter((k) => !soat(k));
  if (sai.length) return dat.elements[sai[0]].focus();
  tin();
  xong.hidden = false;
  xong.focus();
});
$("[data-sua]").addEventListener("click", () => {
  xong.hidden = true;
  dat.elements.ten.focus();
});
tin();

/* ---------- Đổi lựa chọn thì đổi mọi chỗ ---------- */

const banVe = () => {
  for (const e of $$("[data-ve]")) e.innerHTML = svgTruoc(dang(), { ghi: true }); // SVG do mình dựng từ số, không có chữ khách gõ
};
const noi = $("[data-noi]");
let henNoi = 0;
khiDoi((ke) => {
  const chu = chuKe(ke);
  for (const e of $$("[data-k]")) ghi(e, chu[e.dataset.k]);
  ngang.value = ke.ngang;
  ngang.setAttribute("aria-valuetext", `${ke.ngang} cm`);
  tang.value = ke.tang;
  go.value = ke.go;
  for (const e of $$("[data-go]")) e.dataset.go = ke.go;
  for (const a of $$("[data-chon-go]")) a.toggleAttribute("data-dang", a.dataset.chonGo === ke.go);
  banVe();
  tin();
  clearTimeout(henNoi); // đọc giá mới cho người dùng trình đọc màn hình, chờ họ kéo xong
  henNoi = setTimeout(() => ghi(noi, `Kệ ${chu.tom}, cao ${chu.cao}. Tạm tính ${chu.tong}.`), 700);
});

/* ---------- Tháo ráp ---------- */

const hop = $("[data-thao-hop]");
const thanh = $("[data-thao]");
const loiThao = $("[data-loi-thao]");
const nutThao = $("[data-nut-thao]");
const nutGan = $("[data-nut-gan]");
const cho = $("[data-cho]");
let san = null;

const chuThao = (t) => {
  if (t < 0.01) return "Kéo để tháo kệ, thả ra thì kệ tự ráp lại";
  if (t < 0.24) return "Rút nêm. Nêm giữ cho chân ôm sát ván";
  if (t < 0.63) return "Kéo khung hông ra khỏi đầu mộng";
  if (t < 0.75) return "Nhổ chốt giữ xà hông";
  if (t < 0.99) return "Tách chân khỏi xà hông";
  return `Rời hết: ${dem(dang()).tong} món gỗ, không miếng sắt nào`;
};
const bao = {
  t(t) {
    thanh.value = Math.round(t * 100);
    thanh.setAttribute("aria-valuetext", t < 0.01 ? "đang ráp kín" : chuThao(t));
    ghi(loiThao, chuThao(t));
    ghi(nutThao, t > 0.5 ? "Ráp lại" : "Tháo rời hết");
  },
  hien() {
    hero.dataset.song = "";
  },
  mat() {
    delete hero.dataset.song;
    khongCo();
  },
};

/** Máy không chạy được 3D: hình tĩnh lúc đầu, đổi cỡ thì thế bằng bản vẽ. */
let hetCach = false;
function khongCo() {
  hetCach = true;
  hero.dataset.phang = "";
  hop.hidden = true;
}

let dangMo = null;
const mo = () =>
  (dangMo ??= import("../ke3d/san.js")
    .then((m) => m.moSan({ lop: $("[data-lop]"), cho, nen: $("[data-nen]"), ke: dang(), muc, bao }))
    .then((s) => {
      san = s;
      s.doi(dang());
      return s;
    })
    .catch(khongCo));
/** Mở rồi đưa ra liền: khách vừa đụng tới kệ. */
const canNgay = async () => {
  if (hetCach) return null;
  await mo();
  await san?.hien();
  return san;
};

khiDoi((ke) => {
  ghi(loiThao, chuThao(thanh.value / 100)); // đang rời mà đổi cỡ thì số món cũng đổi
  if (san) san.doi(ke);
  canNgay();
});

// Kéo thanh trượt
let tay = false;
thanh.addEventListener("pointerdown", () => (tay = true));
thanh.addEventListener("input", async () => {
  const t = thanh.value / 100;
  (await canNgay())?.keo(t);
});
const buong = () => {
  if (!tay) return;
  tay = false;
  san?.buong();
};
addEventListener("pointerup", buong);
addEventListener("pointercancel", buong);
nutThao.addEventListener("click", async () => {
  const s = await canNgay();
  s && (s.trangThai().t > 0.5 ? s.rap() : s.thao());
});
nutGan.addEventListener("click", async () => {
  const co = nutGan.getAttribute("aria-pressed") !== "true";
  nutGan.setAttribute("aria-pressed", co);
  ghi(nutGan, co ? "Lùi ra xem cả kệ" : "Xem gần khớp mộng");
  (await canNgay())?.gan(co);
});

// Kéo ngang ngay trên chiếc kệ. Vuốt dọc vẫn là cuộn trang (touch-action: pan-y).
let nam = null;
cho.addEventListener("pointerdown", (e) => {
  if (e.button || hetCach) return;
  nam = { id: e.pointerId, x: e.clientX, t: san?.trangThai().t ?? 0, keo: false };
  mo();
});
cho.addEventListener("pointermove", (e) => {
  if (!nam || e.pointerId !== nam.id || !san) return;
  const dx = e.clientX - nam.x;
  if (!nam.keo) {
    if (Math.abs(dx) < 7) return;
    nam.keo = true;
    nam.huong = Math.sign(dx) * (nam.t > 0.5 ? -1 : 1); // đang rời thì kéo chiều nào cũng là khép lại
    cho.setPointerCapture(e.pointerId);
    san.hien();
  }
  san.keo(nam.t + (dx * nam.huong) / (cho.clientWidth * 0.55));
});
const tha = (e) => {
  if (!nam || e.pointerId !== nam.id) return;
  if (nam.keo) san?.buong();
  nam = null;
};
cho.addEventListener("pointerup", tha);
cho.addEventListener("pointercancel", tha);
cho.addEventListener("dragstart", (e) => e.preventDefault());

/* ---------- Lúc nào thì mở 3D ---------- */

const coGl = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};
if (!coGl()) khongCo();
else {
  hop.hidden = false;
  const net = navigator.connection;
  const tiet = net?.saveData || /2g/.test(net?.effectiveType ?? ""); // tiết kiệm dữ liệu thì chờ khách đụng tới
  if (!tiet) {
    const sau = () =>
      (window.requestIdleCallback ?? setTimeout)(
        async () => {
          await mo();
          if (!san || muc() === "off") return; // mức Tắt: tải sẵn, chờ khách đụng tới mới đổi hình
          await san.hien();
          san.he();
        },
        { timeout: 1500 },
      );
    document.readyState === "complete" ? sau() : addEventListener("load", sau);
  }
  // Mức Nhiều: phối cảnh nghiêng theo chuột, trên điện thoại thì theo tay cuộn
  hero.addEventListener("pointermove", (e) => e.pointerType === "mouse" && san?.lia((e.clientX / innerWidth - 0.5) * 2, (0.5 - e.clientY / innerHeight) * 2));
  addEventListener("scroll", () => san && matchMedia("(hover: none)").matches && san.lia(0, Math.min(1.6, scrollY / 300)), { passive: true });
  addEventListener("motion", () => san?.lia(0, 0));
}
