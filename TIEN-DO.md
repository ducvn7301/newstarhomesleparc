# TIẾN ĐỘ – Web 3D chọn căn Le Parc Place

## Đã có (đã kiểm tra)
- Tên dự án: Le Parc Place (ParkCity Hanoi). Ghim Google Map: 20.9619824, 105.7551216 (đã lấy từ link người dùng gửi).
- Số tầng/căn: A 35 tầng (197), B 35 (272), C 32 (177), D 29 (156); tổng 802 căn, diện tích 16.234 m2 (slide 6).
- Mặt bằng tổng thể: Slide dự án.pdf trang 7–9 (tầng 1, 5, 15); ảnh "Tầng điển hình.png" (4294x2900) có tên căn từng toà, mũi tên Bắc (ký hiệu B, góc dưới phải).
- Loại căn + diện tích thông thuỷ: slide 34–80 (A1/A2/A4/A5, B1/B2, C/C1, D1–D4, E, SkyVilla).
- Bảng hàng: NSH - BẢNG HÀNG LE PARC PLACE.xlsx (hiện 36 căn: toà C 21, toà D 15; tầng 8–28; có giá, hướng, view).
- Layout căn: 36 PDF profile (Profile Le Parc) + video từng căn. Ảnh phối cảnh: Thông tin dự án/CGIs. Logo: Logo công ty.

## Còn thiếu / cần hỏi (chưa làm tiếp Giai đoạn 1 khi chưa có)
1. Chiều cao từng tầng (tầng hầm/đế, tầng 5 tiện ích, tầng điển hình, tầng kỹ thuật, tầng mái) – hoặc cao độ sàn từng toà.
2. Một kích thước thật trên mặt bằng (VD: chiều dài một toà, bề rộng một căn, hoặc bản vẽ có thước tỉ lệ / file DXF-DWG).
3. Xác nhận hướng Bắc: mũi tên ở góc dưới phải mặt bằng chỉ lên-trái; có đúng không, hay có số góc chính xác?
4. Bảng hàng mới có 36 căn trên 802 căn: có bảng đủ 802 căn không (cho Giai đoạn 2–3)?
5. Mặt bằng tầng điển hình của toà A, B (hiện chỉ thấy gộp 4 toà ở 1 ảnh; tầng 1, 5, 15 khác nhau).
6. Hotline, tên công ty hiển thị, link Google Sheet giá (cho Giai đoạn 3).

## Giai đoạn
- [x] 1. Tháp 3D trên bản đồ: ĐÃ DỰNG, chờ người dùng xem và đồng ý (index.html, app.js, data/vien-toa.json, data/cau-hinh.json, tools/trich-vien.py)
- [ ] 2. Mặt bằng + căn hộ
- [ ] 3. Giá từ Google Sheet

## Ghi chú kỹ thuật
- Nền bản đồ: dự kiến OpenFreeMap (dùng thương mại được, giữ dòng ghi nguồn). Không dùng tile.openstreetmap.org.
- Slide ghi "DRAFT – lưu hành nội bộ": số liệu có thể đổi; ảnh/bản vẽ chỉ để minh hoạ.

## Giai đoạn 1 – trạng thái (15/12/2026)
- Viền 4 toà tách tự động từ Tầng điển hình.png; tỉ lệ tính từ ô B1 = 135,47 m2 (0,0559 m/px). Hướng Bắc lệch 34° (người dùng xác nhận đúng).
- SỐ TẠM cần thay: chiều cao tầng (data/cau-hinh.json), vị trí neo (dùng nút "Căn chỉnh vị trí" trên trang rồi gửi số), hình khối đế/podium (chưa dựng).
- Chạy thử: python -m http.server 8765 trong thư mục dự án, mở http://localhost:8765
- Toà A, B: mặt bằng riêng chưa công bố; hiện dùng viền từ ảnh tầng điển hình gộp.
- Bảng hàng chỉ 36 căn (toà C, D): giai đoạn 2–3 dùng phần có sẵn.
- Không cần hotline.

## Cập nhật (15/12/2026, lần 2)
- Đã thêm khối đế tầng 1–5 liền nhau (hình TẠM = gộp 4 toà + lấp sân trong; cần đối chiếu mặt bằng tầng 5 slide 8) và nút xoay ⟲ 360° ⟳ (trên máy tính còn xoay bằng chuột phải; điện thoại dùng 2 ngón).
- Giai đoạn 2 cần: xem mục "Hỏi người dùng" gửi trong chat (dải tầng dùng mặt bằng điển hình, layout theo loại căn, view ban công, SkyVilla).

## Giai đoạn 2 (15/12/2026) – ĐÃ DỰNG, chờ người dùng xem
- Mặt bằng + căn: chỉ toà C, D (A, B chưa công bố → khoá, báo "chưa công bố"). Tầng có mặt bằng: C 6–29, D 6–26 (trừ tầng 15); tầng khác báo chưa có.
- Viền 14 căn/tầng tách từ Tầng điển hình.png (tools/tach-can.py → data/can-C.json, can-D.json, mb-*.png); diện tích đo trên ảnh lệch 1–5% so với thông thuỷ (do gồm tường).
- Hướng tính từ mặt bằng khớp bảng hàng 34/36 căn (2 căn A1 số 5 lệch, đang dùng hướng của bảng hàng).
- Layout theo loại căn lấy từ trang 3 các file Profile (assets/layout). B1 và B1 góc đang dùng cùng một hình layout.
- View ban công: hình minh hoạ (nhà quanh từ dữ liệu bản đồ).
- Ghim mới: lat 20.9621621, lng 105.7551216 (người dùng căn chỉnh).
- Mâu thuẫn dữ liệu cần chủ đầu tư xác nhận: A1/A2 (slide 35: A1 107,56 / A2 107,69; bảng hàng ngược lại).
- Chưa làm: tầng 1, 5, 15, SkyVilla; khối đế còn là hình tạm; giai đoạn 3 (giá).

## Chỉnh sửa theo góp ý (15/12/2026, lần 3)
- Khối đế tầng 1–5 nay liền cả 4 toà A, B, C, D (tools/trich-vien.py: gộp 4 toà + lấp sân trong, vẫn là hình TẠM, chưa đối chiếu mặt bằng tầng 5).
- Chế độ mặt bằng: phần toà bị cắt hiện mờ (ghost) để thấy chiều cao thật của toà.
- Chiều cao toà = số tầng × cao tầng tạm (A,B 35; C 32; D 29). Nếu cần chỉnh mái từng toà, cần cao độ thật từ chủ đầu tư.

## Lần 4: bấm tầng ra mặt bằng 2D (15/12/2026)
- Bỏ kiểu cắt toà 3D. Bấm toà trên bản đồ (hoặc nút "Xem mặt bằng tầng N") → mở cửa sổ mặt bằng 2D của đúng tầng, có ◀ ▶ đổi tầng, bấm căn → thẻ layout, nút view ban công.

## Lần 5: Bảng hàng cột phải (15/12/2026)
- Nút "☰ Bảng hàng": 36 căn, đủ cột Excel (kèm giá), tìm kiếm, lọc toà, sắp xếp. Bấm dòng → toà chọn đúng tầng, căn tô đỏ xuyên tường, hiện thẻ thông tin + giá + Profile (PDF đã copy vào assets/profile) + PTG.
- PTG: bảng hàng ghi tên file .xlsx nhưng thư mục chưa có file → nút ghi "chưa có file". Khi có: đặt vào assets/ptg/ và điền đường dẫn.
- Lệch dữ liệu bảng hàng: PP/TD/25/01/B2 và PP/TD/25/3a/B2 có mã căn tầng 25 nhưng cột Tầng ghi 26.
- GIÁ đang nằm trong data/bang-hang.json: ai có link trang đều đọc được. Chỉ để xem thử nội bộ; chưa đưa lên mạng.
