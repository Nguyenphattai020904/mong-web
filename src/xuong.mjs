// Chữ của xưởng: số điện thoại, cỡ hay đóng, câu hỏi. Giá và gỗ nằm ở ke.mjs.
export const DT = "0900 000 325";
export const DT_GOI = DT.replaceAll(" ", "");

/** Đường ráp, theo đúng thứ tự làm. Hình ở src/anh/buoc-*.webp chụp từ mô hình 3D. */
export const BUOC = [
  { ten: "Lắp xà hông vào chân", ta: "Đầu xà ăn sâu vào chân 4,5 cm. Mỗi bên hai chân, vài cây xà, thành một khung." },
  { ten: "Đóng chốt", ta: "Cây chốt vuông xuyên ngang chân và đầu xà. Đóng rồi thì xà hết đường tuột ra." },
  { ten: "Xỏ mặt kệ qua chân", ta: "Đầu mộng của ván chui qua lỗ, ló ra ngoài một khúc. Bước này nên có hai người." },
  { ten: "Gõ nêm xuống", ta: "Nêm trên dày dưới mỏng, gõ tới đâu ván siết vào chân tới đó. Gõ tới khi nghe tiếng đanh là vừa." },
];

export const CO = [
  { ten: "Kệ sách", ta: "Sách khổ A4 dựng đứng vẫn lọt", ke: { ngang: 80, tang: 5, go: "oc-cho" } },
  { ten: "Kệ đầu giường", ta: "Để đèn, sách đang đọc và ly nước", ke: { ngang: 60, tang: 2, go: "xoan-dao" } },
  { ten: "Kệ hồ sơ", ta: "Tầng trên cùng cao 1 mét 82, người thấp phải kê ghế", ke: { ngang: 100, tang: 6, go: "cao-su" } },
  { ten: "Kệ giày cạnh cửa", ta: "Mỗi tầng ba bốn đôi, tầng trên để nón bảo hiểm", ke: { ngang: 90, tang: 3, go: "cao-su" } },
  { ten: "Kệ bày hàng cho tiệm", ta: "Thoáng hai mặt, khách đứng phía nào cũng thấy", ke: { ngang: 120, tang: 4, go: "dua-lao" } },
];

export const HOI = [
  ["Không ốc thì có lung lay không?", "Nêm siết ván ôm sát chân nên kệ đứng chắc. Sau vài tháng gỗ khô đi, nêm có thể lỏng bớt. Gõ thêm một cái là chặt lại."],
  ["Kệ chịu được bao nhiêu?", "Ván dày 2,5 cm cho kệ tới 90 cm, 3 cm cho kệ dài hơn, chất sách kín tầng được. Muốn để bao gạo hay két nước ngọt thì dặn trước, xưởng đóng ván dày thêm."],
  ["Đặt sát hai vách được không?", "Không nên. Đầu mộng ló ra mỗi bên, lại phải chừa chỗ gõ nêm, nên cần hở mỗi bên chừng một gang tay. Chỗ khít vách thì kệ bắt ốc hợp hơn."],
  ["Cần kệ dài hơn 120 cm?", "Dài hơn thì ván dễ võng. Xưởng đóng hai kệ đứng cạnh nhau, hoặc thêm một cặp chân ở giữa. Bạn nhắn số đo, xưởng tính riêng."],
  ["Bao lâu có kệ, trả tiền sao?", "Đóng chừng 10 ngày. Đặt cọc ba phần mười, nhận kệ, ráp xong thấy ưng mới trả phần còn lại."],
  ["Lỡ gãy một món thì sao?", "Mỗi món là một thanh rời, gãy món nào xưởng đóng lại món đó. Không phải bỏ cả chiếc kệ."],
];
