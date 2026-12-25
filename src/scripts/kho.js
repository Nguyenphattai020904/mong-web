// Lựa chọn đang có của khách: bề ngang, số tầng, gỗ. Nằm trên thanh địa chỉ nên gửi link là gửi đúng chiếc kệ đó.
import { chuan, duong, MAC_DINH } from "../ke.mjs";

const q = new URLSearchParams(location.search);
let ke = chuan({ ngang: q.get("ngang"), tang: q.get("tang"), go: q.get("go") });
const nghe = new Set();

export const dang = () => ke;
export const giong = (a, b) => a.ngang === b.ngang && a.tang === b.tang && a.go === b.go;
export function chon(doi) {
  const moi = chuan({ ...ke, ...doi });
  if (giong(moi, ke)) return;
  ke = moi;
  history.replaceState(null, "", giong(ke, MAC_DINH) ? location.pathname + location.hash : duong(ke) + location.hash);
  for (const f of nghe) f(ke);
}
/** Chạy mỗi khi đổi lựa chọn. Lần đầu chỉ chạy nếu khác HTML dựng sẵn. */
export const khiDoi = (f) => {
  nghe.add(f);
  if (!giong(ke, MAC_DINH)) f(ke);
};
export const muc = () => document.documentElement.dataset.motion;
