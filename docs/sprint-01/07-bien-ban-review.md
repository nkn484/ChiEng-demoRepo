# Báo cáo chốt quyết định Sprint 1

**Bản 1.0 · 30/11/2026.** Mười quyết định đã được ghi nhận. D05 và D07 theo chỉ đạo của bạn. Tám quyết định còn lại được chốt theo ủy quyền, ưu tiên phương án đơn giản và dễ kiểm thử. Báo cáo lấy demo ở commit `27591fc` làm mốc.

## Quyết định áp dụng

| Mã | Phương án đã chốt | Lý do |
|---|---|---|
| D01 | Guest xem đề cương và học bài thử đã xác nhận quyền. Tiến độ bài thử lưu cục bộ. Đăng nhập để học khóa đầy đủ và đồng bộ. Sprint 4 triển khai một lần nhập tiến độ theo xác nhận của người dùng, ưu tiên đọc dữ liệu từ cùng origin. | Tránh xây tài khoản guest và cơ chế đồng bộ guest riêng. |
| D02 | Pilot miễn phí theo danh sách mời. Cấp quyền theo đợt và dùng chung ngày hết hạn. Đưa thanh toán ra khỏi phạm vi phát hành hiện tại. | Một luồng cấp quyền đủ cho pilot, chưa cần checkout, hoàn tiền hay đối soát. |
| D03 | Một bảng quyền nội dung dùng chung, ghi nguồn, bằng chứng, phạm vi sử dụng và ngày hết hạn. Phụ trách nội dung kiểm tra thủ công trước mỗi đợt công bố. Nếu bài mẫu chưa rõ quyền, dùng bài và audio tự tạo hoặc đã được phép. | Kiểm soát được tài nguyên ngay từ đợt đầu bằng một bảng, chưa cần CMS quản lý giấy phép. |
| D04 | Hoàn thành theo danh sách hoạt động bắt buộc của phiên bản bài. Hiển thị điểm kiểm tra riêng, dùng 80% làm mốc gợi ý học lại. Cho mở mọi bài trong khóa đã được cấp quyền. | Một quy tắc hoàn thành dễ hiểu, không cần cây tiên quyết hay API mở khóa theo điểm. |
| D05 | Website xin quyền mic và khởi chạy nhận dạng giọng nói qua trình duyệt. AI chỉ chạy qua backend ChiEng. Tách thông báo theo mục đích và duy trì luồng nhập câu trả lời bằng bàn phím. | Giữ quyền thiết bị ở trình duyệt và tập trung kiểm soát truy cập AI ở server. |
| D06 | Chỉ giữ dữ liệu phục vụ tài khoản, tiến độ và hỗ trợ. Áp dụng mặc định ở [danh mục dữ liệu](03-danh-muc-du-lieu.md). Audio, ảnh và nội dung AI chỉ xử lý tạm nếu tính năng tương ứng được bật. Dùng một quy trình tải/xóa dữ liệu cho pilot. | Giảm dữ liệu nhạy cảm phải quản lý, sao lưu và xóa. |
| D07 | Bạn tự điều chỉnh mức quota sau. Giá trị nằm trong cấu hình backend có giới hạn quyền sửa và nhật ký thay đổi. AI tắt khi chưa có quota hợp lệ. | Áp dụng và đổi mức quota tập trung, không cần cập nhật frontend. |
| D08 | Giữ mục tiêu 1.000 CCU trong 4 giờ và các ngưỡng tải gốc. Chuẩn hóa một kịch bản tăng tải từ 0 lên 1.500 CCU trong 5 phút. | Một kịch bản thống nhất để QA lặp lại, giữ nguyên mục tiêu công suất. |
| D09 | Tách frontend từng luồng. Dùng provider danh tính quản lý sẵn, API modular monolith, PostgreSQL, object storage và CDN. Thêm Redis và worker ở mốc cần rate limit hoặc tác vụ nền. | Ít thành phần phải triển khai sớm và dễ đối chiếu với demo. |
| D10 | Dùng một job GitHub Actions trên pull request, Python HTTP server và Playwright Chromium. Pin phiên bản, dùng fixture đã có quyền và bắt đầu bằng luồng bài mẫu. | Một trình duyệt và một luồng đủ để phát hiện lỗi chính khi tách frontend. |

## Bằng chứng và hạng mục còn mở

| Hạng mục | Tình trạng | Vai trò phụ trách bước tiếp theo |
|---|---|---|
| Phạm vi, dữ liệu, NFR và ADR | Đã chốt trong hồ sơ. Các lựa chọn cụ thể về framework, nhà cung cấp và cách triển khai sẽ được kiểm chứng khi đến Sprint tương ứng. | PO và Tech Lead |
| Kiểm tra demo | Chromium mở bài mẫu, phát audio, chấm 10/10 và giữ điểm sau tải lại. Kết quả được ghi trong tài liệu CI. | QA |
| CI skeleton | Đã thêm workflow và smoke test dùng bài/audio tự tạo. Smoke test chạy cục bộ thành công. Hạng mục nghiệm thu CI cần kết quả trên pull request. | Frontend Lead và QA |
| Quyền nội dung | Quy trình đã chốt. CI dùng bài và audio tự tạo. Quyền dùng tài nguyên gốc trên staging hoặc khi công bố cần được xác nhận. | Phụ trách nội dung |
| Xác minh triển khai | Mic, AI, đồng bộ đa thiết bị và 1.000 CCU cần chạy theo các mốc Sprint tương ứng. Đến mốc AI, cần có quota do bạn cấu hình trước khi bật. | Tech Lead, QA và DevOps |

## Rủi ro cần theo dõi

| Rủi ro | Vai trò phụ trách | Bằng chứng để đóng |
|---|---|---|
| Tài nguyên giới hạn cho tự học cá nhân | Phụ trách nội dung | Có hồ sơ quyền hoặc tài nguyên thay thế trước khi đưa lên CI/staging/public |
| Mất hoặc ghi trùng tiến độ khi đổi origin hay sửa bài | Backend Lead | Bảng ánh xạ và kiểm thử nhập lại, lỗi mạng và hai thiết bị ở Sprint 4 |
| Tách frontend làm hỏng audio, deep link hoặc chấm điểm | Frontend Lead và QA | Cùng bộ kiểm tra chạy trên demo và luồng đã tách |
| AI hoặc nhận dạng xử lý dữ liệu ngoài mục đích đã thông báo | Tech Lead | Kiểm tra riêng quyền trình duyệt, gateway, quota và luồng khi từ chối |
| Điểm ảnh 80 cố định trong demo bị dùng như điểm chấm thật | QA và Backend Lead | Gắn nguồn điểm cũ khi nhập, sửa luồng trước khi dùng đánh giá AI |
| Công suất thực tế lệch dự báo | DevOps và QA | Có báo cáo Sprint 17 và số liệu pilot Sprint 18 |

**Bàn giao Sprint 2:** xác nhận kết quả chạy CI trên pull request, sau đó làm lát cắt catalog → Quyển 1, Bài 1 với app shell, routing và khả năng quay về demo nội bộ. Nếu fixture gốc chưa có quyền chạy trên CI/staging, dùng fixture thay thế cùng cấu trúc.

**Dọn tài liệu mỗi Sprint:** cuối Sprint, cập nhật một báo cáo chốt, giữ tài liệu làm nguồn cho Sprint sau và bằng chứng nghiệm thu, gộp nội dung trùng và bỏ bản nháp tạm do Sprint sinh ra sau khi đã chuyển phần cần giữ. Kiểm tra lại liên kết sau khi dọn.
