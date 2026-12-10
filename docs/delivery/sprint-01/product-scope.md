# Phạm vi release và hành trình

Trạng thái: đề xuất để PO duyệt, chưa phải chính sách đã áp dụng vào app.

## Persona

| Persona | Nhu cầu | Luồng thành công |
|---|---|---|
| Người Việt mới học, dùng điện thoại | Bài ngắn, giải thích tiếng Việt, nghe lặp | Chọn quyển → bài → nghe/đọc → bài tập → lưu tiến độ |
| Người học ôn HSK | Ôn từ, SRS và thi thử | Ôn từ đến hạn → làm đề → xem lỗi → học lại |
| Biên tập viên/giảng viên | Sửa nội dung có review | Draft → preview → review → publish → rollback |

## Phạm vi đề xuất

- Guest được học thử; tài khoản phục vụ đồng bộ nhiều thiết bị.
- Release bao gồm 4 quyển sơ cấp và HSK hiện có; trung/cao cấp chưa có dữ liệu,
  không hứa cung cấp chỉ vì demo hiển thị tab.
- Technical alpha ở Sprint 6: account, progress, versioned content, lesson cơ bản.
- Internal beta Sprint 11; CMS Sprint 13; candidate Sprint 17; launch Sprint 18.
- Chưa thu phí, không lớp học live/tổ chức, không leaderboard realtime.
- AI tắt mặc định đến Sprint 14; chỉ bật khi chọn provider, quota, ngân sách và consent.
  Quota khi chưa phê duyệt là 0; không gọi dịch vụ trả phí.
- Không lưu audio/ảnh người học mặc định. Local practice vẫn sử dụng được.
- Đề xuất completion theo các block bắt buộc do nội dung chỉ định; điểm tốt nhất lấy max;
  không khóa bài tiếp theo theo điểm trong release đầu. Cần PO/giảng viên duyệt trước Sprint 4/5.

## Acceptance của journey

1. Guest mở bài, nghe được, lưu cục bộ, refresh không mất tùy chọn/tiến độ.
2. Người dùng đăng nhập và nhập tiến độ guest sau khi xác nhận; không ghi đè điểm cao hơn.
3. Offline phát bài đã tải, thao tác xếp hàng; online sync một lần theo operation ID.
4. User A không đọc/sửa tài nguyên user B, kể cả đổi ID trong request.
5. Editor tạo draft; chỉ reviewer/admin được publish; attempt cũ giữ content version.
6. AI lỗi/vượt quota không ngăn đọc, nghe hoặc bài tập chấm xác định.

## Quyết định cần xác nhận

PO duyệt phạm vi trên và NFR 1.000 CCU trong tài liệu 04; chỉ định người phụ trách
sản phẩm, kỹ thuật, nội dung và vận hành. Các lựa chọn retention trong data-privacy.md
cần duyệt trước thu thập dữ liệu thực. Nhà cung cấp/CDN và ngân sách sẽ chốt trước
triển khai staging có dịch vụ trả phí; không cần để chạy baseline cục bộ.
