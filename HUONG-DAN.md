# Hướng dẫn – Web 3D chọn căn hộ Le Parc Place

## 1. Chạy thử trên máy
Bấm đúp `Chay-thu-tren-may.bat` (cần cài Python), trang mở ở http://localhost:8765.
Không mở file `index.html` trực tiếp bằng chuột đôi – trình duyệt sẽ chặn đọc dữ liệu.

## 2. Đưa lên GitHub và mở web (GitHub Pages)
1. Vào github.com → **New repository** → đặt tên (ví dụ `le-parc-place`) → Create.
2. Tải **toàn bộ nội dung** thư mục này lên (cách dễ nhất: cài *GitHub Desktop*, chọn *Add local repository*, rồi *Commit* và *Push*).
   Tải bằng web (Upload files) được nhưng mỗi lần tối đa 100 file; chia làm vài lần.
3. Vào repo → **Settings → Pages** → *Deploy from a branch* → nhánh `main`, thư mục `/ (root)` → Save.
4. Sau 1–2 phút có địa chỉ dạng `https://<tên-bạn>.github.io/le-parc-place/`.

> ⚠️ **Giá nằm trong `data/bang-hang.json` và các file Profile PDF (có bảng giá).** Với repo công khai, ai có link đều đọc được. GitHub Pages cho repo riêng tư cần gói trả phí. Nếu chưa muốn công khai giá, đừng đưa lên mạng, hoặc xoá cột giá trong `data/bang-hang.json` và bỏ thư mục `assets/profile/`.

## 3. Cập nhật BẢNG HÀNG
1. Chép file Excel bảng hàng mới (cùng cấu trúc cột như file cũ) vào `cap-nhat/bang-hang/`.
2. (Nếu có) chép các file Profile PDF vào `cap-nhat/profile/` và file Phiếu tính giá `.xlsx` vào `cap-nhat/ptg/`.
   Tên file theo mã căn, dấu `/` đổi thành `_`, ví dụ căn `PP/TC/9/01/D2` → `PP_TC_9_01_D2.pdf` và `PP_TC_9_01_D2.xlsx`.
3. Bấm đúp `cap-nhat/Cap-nhat-bang-hang.bat` (lần đầu cài thư viện: `python -m pip install openpyxl`).
   Chương trình ghi lại `data/bang-hang.json`, báo cảnh báo nếu mã căn lệch cột Tầng hoặc loại căn chưa có layout.
4. Commit và Push lên GitHub như bước 2.

Căn đã có trong bảng hàng nhưng thuộc toà chưa mở (A, B) vẫn hiện trong bảng; chỉ chưa xem được vị trí 3D.

## 3b. Nối GOOGLE SHEET (giá + tình trạng, tự cập nhật)
Trang tô màu từng căn trên mặt bằng theo **Tình trạng**: xanh = Còn, vàng = Giữ chỗ, xám = Đã bán, xám nhạt = chưa cập nhật. Bảng hàng có thêm cột và bộ lọc Tình trạng.
1. Vào Google Sheets → **File → Import** → tải `cap-nhat/mau-google-sheet.csv` (đã điền sẵn 36 căn; giữ nguyên tên các cột).
2. Cột **Tình trạng** gõ: `Còn`, `Giữ chỗ` hoặc `Đã bán`. Sửa giá trực tiếp trong sheet; thêm căn mới bằng cách thêm dòng (mã căn dạng `PP/TC/10/02/B1`).
3. **File → Share → Publish to web** → chọn sheet và định dạng **Comma-separated values (.csv)** → Publish → chép đường link.
4. Dán link vào `data/cau-hinh.json`, mục `nguon_du_lieu` → `google_sheet_csv`. Trang tự đọc lại sau mỗi 5 phút (`lam_moi_giay`). Để trống = dùng `data/bang-hang.json`.
5. Nếu sheet không đọc được, trang quay về dữ liệu trong file và ghi chú dưới chú giải mặt bằng.

> ⚠️ "Publish to web" làm **ai có link sheet cũng đọc được giá và tình trạng**, và link nằm trong `cau-hinh.json` mà mọi người xem được. Muốn giá chỉ dành cho nhân viên thì cần lập trình viên làm lớp đăng nhập; đừng đưa mật khẩu hay khoá vào file của trang.

## 4. Đưa thông tin TOÀ A, TOÀ B
Hiện toà A, B bị khoá (chưa công bố): vẫn thấy khối 3D nhưng không bấm vào được. Viền từng căn của A, B đã được tách tạm từ ảnh tầng điển hình và để sẵn trong `cap-nhat/toa-A-B/`.
Khi có thông tin chính thức:
1. Mở `cap-nhat/toa-A-B/loai-can-A-B.json`, điền số phòng ngủ, diện tích thông thủy và đường dẫn ảnh layout của từng loại căn (chép ảnh vào `assets/layout/`).
2. Nếu mặt bằng toà thay đổi (viền căn, tên căn): thay `cap-nhat/toa-A-B/can-A.json` (hoặc B) và `mb-A.png` (hoặc B) bằng bản mới.
3. Chạy lệnh (thay số tầng bằng số thật; số cuối là các tầng bỏ qua, ví dụ tầng 15):
   ```
   python cap-nhat/mo-toa-A-B.py A 6 31 15
   python cap-nhat/mo-toa-A-B.py B 6 33 15
   ```
4. Thêm các căn toà A, B vào Excel bảng hàng và làm mục 3.
5. Mở lại trang, kiểm tra, rồi Commit và Push.

Muốn khoá lại: mở `data/cau-hinh.json`, thêm `"A"` vào dòng `"toa_khoa"`.

## 5. Các số đang là SỐ TẠM – cần thay khi có số thật
- Chiều cao tầng: `data/cau-hinh.json` → `cao_tang_TAM`.
- Hình khối đế tầng 1–5 và hoa văn mặt đứng: đang vẽ tạm.
- Vị trí cụm toà: nút "Căn chỉnh vị trí" trên trang, rồi chép số vào `ghim` và `xoay_them_do` trong `data/cau-hinh.json`.
- Dải tầng có mặt bằng điển hình: `data/cau-hinh.json` → `mat_bang_tang`.

## 6. Cần xác nhận với chủ đầu tư
- Diện tích A1 / A2: slide dự án ghi ngược với bảng hàng (đang dùng bảng hàng).
- Hai căn `PP/TD/25/01/B2`, `PP/TD/25/3a/B2`: mã căn ghi tầng 25, cột Tầng ghi 26.
- Chưa có file Phiếu tính giá (PTG) trong thư mục.
- Tài liệu dự án ghi "DRAFT – lưu hành nội bộ".

## 7. Cấu trúc thư mục
- `index.html`, `app.js`, `style.css` – trang web. `vendor/` – MapLibre GL, Three.js (chép sẵn, không cần internet cho thư viện).
- `data/` – dữ liệu: viền toà, viền căn, bảng hàng, cấu hình. `assets/` – logo, layout, Profile PDF.
- `tools/` – chương trình tách viền từ ảnh mặt bằng (chỉ cần khi làm lại từ tài liệu gốc).
- Bản đồ nền: OpenFreeMap (dùng thương mại được) – cần internet khi xem; giữ dòng ghi nguồn ở góc bản đồ.
