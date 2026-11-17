# 06. Runbook kiểm thử tải và mở production

## 1. Kịch bản người dùng

| Scenario | Tỷ lệ tải |
|---|---:|
| Mở catalog/bài học | 20% |
| Đọc và tải lesson data | 15% |
| Phát audio qua CDN | 25% |
| Làm/nộp bài tập | 20% |
| Lưu progress/SRS | 10% |
| Luyện nói client-side | 7% |
| Gọi AI gateway | 3% |

Không load test dịch vụ AI bên thứ ba nếu chưa được cho phép. Mock provider hoặc đặt quota riêng cho performance environment.

## 2. Các bài test

### Smoke

- 1-5 VU.
- Chạy mỗi pull request hoặc deploy staging.
- Kiểm tra login, mở bài, submit answer, sync progress.

### Average load

- Ramp lên 1.000 CCU trong 15 phút.
- Giữ 1.000 CCU trong 60 phút.
- Ramp down 10 phút.

### Stress

- 1.000 -> 1.500 -> 2.000 CCU.
- Xác định điểm saturation và hành vi degradation.

### Spike

- 100 -> 1.500 CCU trong 5 phút.
- Giữ 10 phút, về 100.

### Soak

- 1.000 CCU trong 4-8 giờ.
- Quan sát memory leak, connection, DB growth, queue lag.

### Failure/DR

- Dừng một API instance.
- Mô phỏng Redis unavailable.
- AI provider timeout.
- DB restore từ backup.
- CDN stale/404 asset.

## 3. Pass/fail thresholds

- HTTP failure < 1%.
- API read p95 < 500 ms.
- Progress write p95 < 800 ms.
- Không mất hoặc duplicate operation.
- DB CPU p95 < 70%; connection < 70% pool.
- API memory không tăng tuyến tính trong soak test.
- Queue AI oldest job < 30 giây trong quota thiết kế.
- CDN hit ratio >= 95% sau warm-up.

## 4. Dữ liệu kiểm thử

- Tài khoản riêng cho load test.
- Question/lesson IDs đa dạng, không dồn cùng một row.
- Think time ngẫu nhiên giống người học.
- Cache cold và warm chạy riêng.
- Không dùng production PII.
- Có cleanup theo namespace/test run ID.

## 5. Go/no-go checklist

### Product/content

- Không có lỗi đáp án P0/P1.
- Bốn quyển và HSK pass validation.
- Chính sách completion, quota AI và support đã công bố.

### Engineering

- Migration production đã rehearsal.
- Rollback application/content đã test.
- Load test đạt 1.000 CCU.
- Backup restore đạt RPO/RTO.
- Feature flags và kill switch AI sẵn sàng.

### Security/privacy

- Không còn critical/high open issue.
- Consent micro/AI rõ ràng.
- Export/delete/retention jobs hoạt động.
- Secrets và production access được review.

### Operations

- Dashboard/alerts chạy.
- On-call owner và escalation list rõ.
- Status page/support channel sẵn sàng.
- CDN/DB/AI budget alerts cấu hình.

## 6. Rollout

1. Internal users.
2. Pilot 50-100 user trong 3-5 ngày.
3. 10% traffic trong ít nhất 2 giờ cao điểm.
4. 25% traffic trong 1 ngày.
5. 50% traffic trong 1 ngày.
6. 100% nếu SLO và support volume đạt mục tiêu.

Tự động dừng rollout nếu:

- Error > 2% trong 10 phút.
- Progress write failure > 0,5%.
- Login failure tăng gấp 3 baseline.
- DB/CPU/connection vượt ngưỡng scale.
- AI cost/hour vượt budget guardrail.
- Có bằng chứng mất dữ liệu người dùng.

## 7. Sau launch

- War room 48 giờ đầu.
- Review metrics hằng ngày trong 2 tuần.
- Post-launch review sau 7 ngày.
- Thay capacity assumptions bằng dữ liệu thực.
- Lập backlog tối ưu theo bottleneck đã đo, không tối ưu dựa trên phỏng đoán.

