// Đường dẫn các hình chụp từ mô hình 3D (cong-cu/chup.mjs).
const file = import.meta.glob("./anh/*.webp", { eager: true, query: "?url", import: "default" });
export const anh = (ten) => {
  const url = file[`./anh/${ten}.webp`];
  if (!url) throw new Error(`Chưa có hình ${ten}`);
  return url;
};
