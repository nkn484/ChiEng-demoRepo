# Bộ tài liệu kiến trúc vận hành hệ thống học tiếng Trung

Phiên bản: 1.0  
Mục tiêu tải: 1.000 người dùng đồng thời (CCU)  
Chu kỳ delivery: Sprint 1 tuần

## Phạm vi

Bộ tài liệu này chuyển bản demo tĩnh hiện tại thành định hướng cho một sản phẩm có tài khoản, đồng bộ tiến độ, CMS, SRS, luyện nói, AI và khả năng vận hành ổn định ở mức 1.000 CCU.

Các tài liệu:

1. [Kiến trúc mục tiêu](./01-target-architecture.md)
2. [Ước lượng tải, dung lượng và băng thông](./02-capacity-bandwidth.md)
3. [Cấu hình VPS và phương án triển khai](./03-vps-deployment-options.md)
4. [Yêu cầu phi chức năng và tiêu chí nghiệm thu](./04-non-functional-requirements.md)
5. [Kế hoạch 18 Sprint, mỗi Sprint 1 tuần](./05-weekly-sprint-plan.md)
6. [Runbook kiểm thử tải và mở bán](./06-load-test-and-launch-runbook.md)

## Số liệu nền từ demo

| Nhóm | Số file | Dung lượng |
|---|---:|---:|
| Audio | 217 | 160,38 MiB |
| Dữ liệu bài học | 28 | 26,76 MiB |
| Hình ảnh | 206 | 3,28 MiB |
| Thư viện | 1 | 0,04 MiB |
| Toàn bộ repo | 455 | 190,79 MiB |

## Giả định sản phẩm

- 1.000 CCU là người đang học đồng thời, không phải 1.000 kết nối WebSocket bắt buộc.
- Không có lớp học video trực tiếp trong giai đoạn này.
- Audio, ảnh và dữ liệu bài học được phân phối qua CDN/object storage.
- Phân tích pitch tiếp tục chạy trên thiết bị người học.
- Audio luyện nói không được lưu mặc định.
- Backend phục vụ tài khoản, tiến độ, attempt, SRS, CMS, analytics nghiệp vụ và AI gateway.
- Quy mô tham chiếu năm đầu: 50.000 tài khoản, 10.000 DAU, peak 1.000 CCU.

## Quyết định cần PO xác nhận trước Sprint 2

- Đăng nhập bắt buộc hay cho phép guest.
- Có bán gói trả phí ngay hay chưa.
- Giới hạn lượt AI/người/ngày.
- Có lưu audio/ảnh của người học hay chỉ xử lý tạm thời.
- Thời gian retention cho attempts, audit log và dữ liệu AI.
- Điều kiện hoàn thành bài và mở khóa bài tiếp theo.
- Có yêu cầu lớp học trực tiếp, giáo viên hoặc tổ chức/trường học trong release đầu không.

## Tài liệu tham chiếu kỹ thuật

- [MDN Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API): cache/offline và yêu cầu secure context.
- [web.dev Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds?hl=en): LCP, INP, CLS và cách đánh giá p75.
- [Grafana k6 - Load testing websites](https://grafana.com/docs/k6/latest/testing-guides/load-testing-websites/): mô hình scenario, protocol/browser test, think time và thresholds.
- [Grafana k6 - Automated performance testing](https://grafana.com/docs/k6/latest/testing-guides/automated-performance-testing/): smoke, average, stress, spike và soak test.
- [OWASP Developer Guide](https://owasp.org/www-project-developer-guide/): checklist authentication, session, access control và application security.

Các con số capacity trong bộ tài liệu là giả định thiết kế, không phải benchmark của production. Phải cập nhật sau pilot bằng CDN logs, API metrics và database growth thực tế.

