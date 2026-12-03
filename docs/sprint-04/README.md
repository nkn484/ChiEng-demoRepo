# Sprint 4 · Tiến độ học và đồng bộ ngoại tuyến

Người học đã đăng nhập có thể hoàn thành hoạt động trong bài đang mở khi mất mạng. Trình duyệt lưu thay đổi vào IndexedDB và gửi khi kết nối trở lại. Mỗi tài khoản có hàng đợi và bộ nhớ tiến độ riêng. Khách tiếp tục học thử và lưu tại thiết bị. [Kế hoạch Sprint 4](../architecture/05-weekly-sprint-plan.md#sprint-4--progress-service-và-offline-queue)

## Quy tắc đồng bộ

| Tình huống | Hành vi |
|---|---|
| Hai thiết bị cập nhật cùng hoạt động | PostgreSQL lấy hợp của các mục đã hoàn thành và giữ điểm lớn nhất, kể cả điểm 0. Phiên bản của mục tăng khi kết quả tổng hợp thay đổi. |
| Timeout hoặc tải lại sau khi server đã ghi | Trình duyệt gửi lại cùng `operation_id`. Server nhận biết thao tác trùng. Trình duyệt xóa thao tác khỏi hàng đợi trong cùng giao dịch IndexedDB với bước cập nhật kết quả đã xác nhận. |
| Đổi tài khoản trong lúc còn thao tác chờ | Backend lấy người dùng từ cookie, kiểm tra lại phiên trong giao dịch và đối chiếu tài khoản đang hiển thị. Hàng đợi của tài khoản cũ tiếp tục khi phiên tương ứng được xác nhận. |
| Nhập tiến độ khách | Trong **Hồ sơ**, người học xem email đích, chọn bộ bài và xem số mục hợp lệ trước khi bấm **Nhập tiến độ vào tài khoản này**. Nhập lại cùng snapshot từ cùng nguồn dùng lại các mã thao tác. Bản gốc vẫn còn trên thiết bị. |
| Đổi địa chỉ website | Tại trang nguồn có tiến độ khách, bấm **Xuất tiến độ khách**. Tại trang đích, chọn tệp trong **Hồ sơ**, xem tóm tắt rồi xác nhận nhập. |

Bản đồ `demo-v1` bao phủ 816 block của bốn quyển. `sample-v1` có không gian mã riêng cho bài mẫu tự tạo. Hai bộ bài cùng có khóa cũ `b1-1`, nên người học chọn đúng nguồn đối với dữ liệu cũ chưa ghi phiên bản. Tệp xuất từ phiên bản này ghi cả phiên bản, mã nguồn và tiến độ khách. Bản nhập hợp nhất completion, điểm block và điểm kiểm tra cuối bài. Giá trị ngoài phạm vi, số lượt kiểm tra cũ và nhóm checkbox chi tiết được báo trong phần tổng số mục ngoài phạm vi. Bản xuất giữ nguyên các trường này. [Mã ánh xạ](../../app/progress-model.js)

Sổ thao tác ghi nguồn `guest_import` hoặc `practice` cùng thời điểm server nhận. Cả hai loại điểm là kết quả tổng hợp do trình duyệt cung cấp. Lịch sử từng lượt làm và việc tái chấm theo đáp án thuộc Sprint 7. Tải bài và audio để mở mới khi hoàn toàn mất mạng thuộc Sprint 8. Nếu người dùng xóa dữ liệu trình duyệt trước khi đồng bộ, các thao tác chỉ còn trên thiết bị có thể mất.

## API và cơ sở dữ liệu

`GET /api/progress` trả kết quả chuẩn theo từng mục. `POST /api/progress` nhận `version = 1` và từ 1 đến 20 thao tác. Mỗi thao tác có `operation_id` dạng UUID, `key`, `done`, `score` và nguồn tùy chọn. Cả hai endpoint dùng `X-Progress-Account` lấy từ `accountId` của phản hồi xác thực. Mỗi lần ghi cần đúng Origin. Giới hạn ban đầu là 600 yêu cầu ghi trong 15 phút cho mỗi tài khoản, mỗi body tối đa 4 KiB.

Server ghi cả lô trong một giao dịch và trả biên nhận, số thao tác mới/trùng và trạng thái chuẩn. Cùng UUID nhưng khác payload trả HTTP 409 và toàn bộ lô được rollback. Hai bảng bật RLS. Runtime được đọc/thêm biên nhận và cập nhật bảng tổng hợp. Các vai trò Data API không có quyền truy cập hai bảng. Khi xóa hồ sơ ở DB, khóa ngoại xóa dữ liệu tiến độ và biên nhận liên quan. [Migration](../../server/migrations/003-progress.sql) · [Quy trình chạy migration trên staging](../../supabase/README.md)

## Bằng chứng nghiệm thu

- Chromium hoàn thành hoạt động đã mở khi thiết bị A offline. Thiết bị B đạt 100 điểm. Kết quả 50 đến sau từ A vẫn giữ mốc hoàn thành và điểm 100.
- Sau khi PostgreSQL commit, kiểm thử chủ động làm mất phản hồi và tải lại tab. Hàng đợi gửi lại đúng các UUID, server giữ đúng một biên nhận cho mỗi UUID.
- Đổi cookie khi còn thao tác chờ giữ nguyên tiến độ của tài khoản đích. Đăng nhập lại tài khoản nguồn hoàn tất lần nhập. Lặp lại snapshot trả biên nhận trùng.
- Xuất JSON ở một origin và chọn tệp ở origin khác chỉ ghi sau khi xác nhận. Một snapshot tổng hợp gồm 27 mục hợp lệ được tách thành nhiều lô, nhập đủ và báo một mục ngoài phạm vi.

CI chạy các ca trên với PostgreSQL, GoTrue, Mailpit, Chromium và bài mẫu tự tạo. Staging managed cần áp dụng migration 003 và chạy lại các luồng qua tên miền khi có kết nối triển khai. [Kiểm thử tích hợp Sprint 4](../../tests/integration/progress-cases.cjs)
