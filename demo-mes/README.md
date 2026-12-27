# MES Camera AI (bản demo)

Web quản lý quy trình sản xuất Camera AI: lệnh sản xuất, trạm thao tác, truy xuất, vật tư và IQC, chất lượng, giám sát máy, bảo trì.

**Toàn bộ số liệu là mô phỏng.** Ngưỡng đo, thời gian chu kỳ và tồn kho là giả định, khai báo trong `src/domain/catalog.js`.

## Chạy

```bash
npm install
npm run dev      # mở địa chỉ hiện ra trong terminal
npm test         # kiểm thử luật nghiệp vụ
npm run build    # ra thư mục dist/, đưa lên bất kỳ máy chủ web tĩnh nào
```

## Kịch bản trình diễn (khoảng 5 phút)

Bấm **Tạm dừng** ở góc trái trước khi bắt đầu.

1. **Lệnh sản xuất**, chọn WO-004: hệ thống chặn phát hành vì thiếu Flash NAND.
2. **Vật tư và IQC**, chọn LOT-0024, đánh dấu đủ hồ sơ, bấm Kết luận IQC. Quay lại WO-004 và phát hành.
3. **Trạm thao tác**, trạm Lắp ống kính: nhập độ nét tâm 0,2 và độ nét góc 0,4. Nút Đạt bị khóa, chỉ ghi nhận lỗi được.
4. **Chất lượng**: đưa sản phẩm lỗi về sửa, hoặc loại bỏ.
5. **Truy xuất**: tra SN000003, rồi bấm vào một lô linh kiện để xem mọi sản phẩm dùng lô đó.
6. **Giám sát máy**: chọn Lò hàn reflow, bấm Tạo sự cố thử, rồi Chạy tiếp. Khoảng 10 giây sau máy tự dừng. Tạo phiếu sửa chữa và hoàn tất ở mục **Bảo trì**.
7. **Lệnh sản xuất**, WO-001: nhập kết quả OQC và kết luận lô.

Nút **Dữ liệu ban đầu** đưa mọi thứ về lúc đầu.

## Sản phẩm trong demo

- **CAM-IN3**, trong nhà: sản phẩm chính.
- **CAM-OUT3**, ngoài trời: hướng phát triển, chạy một lệnh nhỏ (WO-003). Có thêm bước đo rò khí.
- **CAM-PRO4**: minh họa tuyến có X-ray cho chip BGA.

## Cấu trúc

- `src/domain/`: luật nghiệp vụ thuần JavaScript, không phụ thuộc giao diện (AQL, OEE, FPY, FIFO, định tuyến, dự báo, mô phỏng)
- `src/pages/`: 9 màn hình
- `src/store.jsx`: trạng thái, lưu trong localStorage của trình duyệt
- `test/`: kiểm thử

## Chưa có

Máy chủ, cơ sở dữ liệu dùng chung, đăng nhập và phân quyền, kết nối máy thật. Mỗi trình duyệt có dữ liệu riêng.
