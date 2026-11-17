# 04. Yêu cầu phi chức năng và tiêu chí nghiệm thu

## 1. Availability và khôi phục

| Chỉ tiêu | Mục tiêu launch |
|---|---:|
| Availability tháng | >= 99,9% |
| RPO | <= 5 phút |
| RTO | <= 60 phút |
| Backup DB | Daily + PITR |
| Restore drill | Mỗi quý |
| Rollback application | <= 15 phút |
| Rollback content | <= 10 phút |

## 2. Hiệu năng

- LCP p75 <= 2,5 giây.
- INP p75 <= 200 ms.
- CLS p75 <= 0,1.
- API read p95 <= 500 ms.
- Progress write p95 <= 800 ms.
- API error < 1% tại 1.000 CCU.
- Audio CDN error < 0,1%.
- Lesson đã cache mở <= 1 giây trên thiết bị mục tiêu.
- Phân tích pitch không block main thread quá 100 ms liên tục.

## 3. Capacity

- Sustained 1.000 CCU trong 4 giờ.
- 200 API RPS sustained.
- 400 API RPS spike 5 phút.
- Spike 0 -> 1.500 CCU trong 5 phút không mất dữ liệu.
- Không duplicate progress khi retry.
- CDN chịu 128 Mbps peak media với headroom đã nêu.

## 4. Security

- HTTPS toàn bộ.
- Server-side authorization cho mọi resource người dùng/admin.
- Không có secret/API key trong client bundle.
- Password/identity dùng provider hoặc chuẩn lưu mật khẩu an toàn.
- Rate limit login, progress, upload và AI.
- CSP, secure cookie/token policy, dependency scan.
- Signed upload; kiểm tra type/size; ảnh/audio có retention policy.
- Audit mọi publish/rollback và thao tác admin nhạy cảm.
- Security checklist tham chiếu OWASP ASVS.

## 5. Privacy

- Consent tách biệt cho micro, speech recognition và AI.
- Audio luyện nói không lưu mặc định.
- Người dùng có thể tải/xóa dữ liệu.
- Retention được công bố và tự động thực thi.
- Không dùng bài làm để train nếu chưa có consent rõ ràng.
- Data processing inventory ghi rõ dịch vụ thứ ba.

## 6. Accessibility và compatibility

- Điều hướng bàn phím cho luồng học chính.
- Focus visible và label cho control.
- Không chỉ dùng màu để báo đúng/sai.
- Transcript cho audio quan trọng.
- Responsive từ 360 px.
- Chrome/Edge hai phiên bản gần nhất; Safari iOS hiện hành; Chrome Android.
- Thiết bị Android thấp mục tiêu: 4 GiB RAM, CPU phổ thông.

## 7. Data integrity

- Mọi write retry-safe bằng operation ID.
- Migration có forward/rollback plan.
- Attempt append-only; score tổng hợp có thể tái tính.
- Content version gắn với attempt.
- Không publish nội dung nếu validation schema/audio reference thất bại.

## 8. Observability

- Mọi request có trace/request ID.
- Frontend error gắn app release và content version.
- Dashboard: traffic, latency, error, saturation, DB, CDN, AI cost.
- Alert có severity, owner, channel và runbook.
- Synthetic test kiểm tra login, mở bài, phát audio, lưu tiến độ mỗi 5 phút.

## 9. Definition of Done dùng chung

Một story chỉ Done khi:

- Có acceptance test.
- Có unit/integration test phù hợp.
- Có telemetry/error handling.
- Không có lỗi accessibility nghiêm trọng trong luồng liên quan.
- Đã cập nhật schema/API/content documentation.
- Đã review security/privacy nếu xử lý dữ liệu người dùng.
- Deploy được lên staging bằng pipeline.
- Có rollback hoặc feature flag cho thay đổi rủi ro.

