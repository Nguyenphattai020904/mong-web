# Mộng, xưởng mộc ráp mộng

**Xem demo: https://mong.nguyenphattai.id.vn**

[![Mộng, xưởng mộc ráp mộng](public/chia-se.jpg)](https://mong.nguyenphattai.id.vn)

Khách tự chỉnh kích thước chiếc kệ 3D, tháo ráp từng mộng, thấy giá đổi theo.

- **Công nghệ:** Astro, CSS thuần, JavaScript, Three.js (3D), Cloudflare Workers
- **Người làm:** Nguyễn Phát Tài, https://nguyenphattai.id.vn
- **Bản mẫu:** thương hiệu, giá và thông tin cửa hàng là giả định, không bán hàng thật
- **Bản quyền:** mã để xem và tham khảo. Muốn dùng lại thì hỏi tôi trước. Phông, ảnh, mẫu 3D của người khác theo giấy phép riêng của họ

Lệnh nào có đường dẫn `D:/TAI/...` thì dùng công cụ trên máy của tôi, không nằm trong kho này. Chạy và build web thì không cần tới.

---

Landing page mẫu cho một xưởng mộc giả định, đóng kệ ráp mộng không ốc vít. Astro, CSS thuần, `three` cho chiếc kệ 3D.

## Chạy

```
npm install
npm run dev      # http://localhost:4325
npm run build    # ra thư mục dist
```

## Sửa ở đâu

| Muốn sửa | File |
| --- | --- |
| Giá gỗ, công đục, công chà nhám, bốn loại gỗ, cỡ nhỏ nhất và lớn nhất | đầu file `src/ke.mjs` |
| Kích thước chân, mộng, nêm, xà | `src/ke.mjs`, hàm `mon()` |
| Số điện thoại, bốn bước ráp, năm cỡ hay đóng, câu hỏi | `src/xuong.mjs` |
| Tiêu đề và lời dẫn từng phần | `src/components/*.astro` |
| Màu, cỡ chữ | đầu file `src/styles.css` |
| Màu và vân của gỗ 3D | `src/ke3d/go.js` |
| Tên miền | `astro.config.mjs`, và hàm `tinNhan()` trong `src/ke.mjs` |

Hình 3D, bản vẽ, số món, số đo, giá và tin nhắn đều tính từ danh sách món gỗ trong `mon()`. Sửa một chỗ là đổi hết.

## Chụp lại hình

Đổi kích thước kệ hoặc màu gỗ thì hình tĩnh cũng phải chụp lại. Mở `npm run dev`, rồi chạy:

```
node cong-cu/chup.mjs
```

Đổi cỡ mặc định hay chỗ đặt máy ảnh thì bài thử sẽ báo những con số cần chép lại trong `src/styles.css`.

## Kiểm

Chạy trên bản đã build:

```
node kiem/thu.mjs                                  # phần chỉnh kệ, tháo ráp, tính giá, đặt kệ
node D:/TAI/landing-chung/kiem.mjs mong-web        # bộ kiểm chung cho các trang mẫu
```

`node kiem/thu.mjs "tháo ráp"` chỉ chạy một nhóm. `kiem/xem.mjs` chụp trang ở cỡ màn tùy chọn để xem bằng mắt.

## Phông

Alfa Slab One và Commissioner, giấy phép SIL Open Font License, nằm trong `src/fonts`.
