# NFR, SLO và kế hoạch đo

**Trạng thái: giữ ngưỡng phát hành theo D08.** Sprint 1 chốt định nghĩa, cách đo và vai trò phụ trách. Bằng chứng đủ tải, phục hồi và vận hành thuộc Sprint 17–18. Một người dùng đồng thời (CCU) ở đây là phiên mô phỏng một người đang học với thao tác và thời gian đọc/nghe theo kịch bản.

| Tiêu chí theo docs | Cách đo | Người đo và thời điểm |
|---|---|---|
| Availability tháng ≥ 99,9% | Tỷ lệ lần synthetic check thành công trong tháng theo luồng đăng nhập, mở bài, phát audio và lưu tiến độ. Chốt vùng đo và cách tính lần lỗi trước pilot | DevOps, Sprint 17–18 |
| API đọc p95 ≤ 500 ms, ghi tiến độ p95 ≤ 800 ms, API error < 1% | Tách nhóm endpoint. Đo từ client với mã trạng thái, request ID và server metrics. Tách lỗi hạ tầng khỏi lỗi kiểm tra dữ liệu hợp lệ | QA và Backend, Sprint 17 |
| 1.000 CCU trong 4 giờ, 200 API RPS duy trì, 400 RPS trong 5 phút | Soak 1.000 CCU với think time và tỷ lệ thao tác theo runbook. Dùng bài kiểm thử thông lượng riêng cho 200/400 RPS để tránh suy diễn RPS từ CCU | QA và DevOps, Sprint 17 |
| Tăng nhanh đến 1.500 CCU trong 5 phút, không mất/trùng thao tác | So sánh tập operation ID đã xác nhận và trạng thái cuối. Gửi lại thao tác sau lỗi mạng mô phỏng và đo từ lúc tăng tải | QA và Backend, Sprint 17 |
| Audio CDN error < 0,1%, cache hit ≥ 95% sau warm-up, peak media 128 Mbps | Đo request audio riêng, kiểm tra HTTP Range và seek, ghi tỷ lệ hit, lỗi và throughput. Chạy cold cache và warm cache riêng | DevOps và QA, Sprint 5 và 17 |
| LCP p75 ≤ 2,5 giây, INP p75 ≤ 200 ms, CLS p75 ≤ 0,1, mở bài đã cache ≤ 1 giây | Đo trang khóa và bài học trên thiết bị mục tiêu. Đo mở bài đến khi nội dung có thể tương tác. Ghi cấu hình thiết bị, mạng và trạng thái cache | Frontend và QA, lấy số cơ sở Sprint 2, kiểm tra Sprint 17–18 |
| Phân tích pitch không chặn luồng chính liên tục quá 100 ms | Dùng trace hiệu năng trên Android mục tiêu với mẫu audio có độ dài đại diện, đồng thời thử thao tác UI | Frontend và QA, Sprint 9 |
| RPO ≤ 5 phút, RTO ≤ 60 phút | Diễn tập khôi phục từ backup/PITR và chạy lại luồng chính. Tính RPO từ điểm dữ liệu được khôi phục, RTO từ lúc sự cố đến lúc dịch vụ qua smoke test | DevOps và Backend, Sprint 17 |
| Rollback app ≤ 15 phút, nội dung ≤ 10 phút | Đo từ lúc phát lệnh quay lui đến khi synthetic test và request kiểm tra phiên bản đều thành công | DevOps và phụ trách nội dung, Sprint 13 và 17 |

## Điều kiện nghiệm thu chức năng và vận hành

- **Bảo mật:** kiểm tra phân quyền giữa hai tài khoản, khóa vai trò CMS, rate limit, CSP và HTTPS. Kiểm tra secret trong bundle và signed upload nếu tính năng upload được bật.
- **Quyền riêng tư:** kiểm tra website xử lý riêng việc từ chối mic, không bật nhận dạng và từ chối dùng AI. Xác nhận trình duyệt không gọi trực tiếp provider AI của hệ thống. Kiểm tra quyền sửa quota, việc backend thực thi quota, thu hồi đồng ý, tải/xóa dữ liệu và thời hạn lưu theo [danh mục dữ liệu](03-danh-muc-du-lieu.md).
- **Trợ năng và tương thích:** chạy luồng học bằng bàn phím, kiểm tra focus và nhãn đọc màn hình, transcript audio và thông báo đúng/sai bằng chữ. Đo từ 360 px và kiểm thử các trình duyệt theo NFR gốc.
- **Toàn vẹn nội dung:** kiểm thử retry, tái tính điểm từ đáp án đã lưu, và chặn xuất bản khi media/schema thiếu. Ghi version ứng dụng và nội dung trong kết quả.
- **Quan sát:** dashboard API, DB, CDN, chi phí AI, alert có owner và đường dẫn runbook. Load test AI dùng provider giả lập hoặc môi trường/quota có phép.

Docs NFR nêu tăng từ 0 lên 1.500 CCU, còn runbook dùng 100 lên 1.500. Theo D08, khi triển khai bộ kiểm thử, dùng **một kịch bản từ 0 lên 1.500 CCU trong 5 phút**. Bài soak giữ 4 giờ ở 1.000 CCU. Bài average 60 phút dùng để đo tải thường.

[NFR gốc](../architecture/04-non-functional-requirements.md) · [Mô hình tải](../architecture/02-capacity-bandwidth.md) · [Runbook](../architecture/06-load-test-and-launch-runbook.md)
