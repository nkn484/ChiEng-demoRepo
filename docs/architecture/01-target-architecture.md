# 01. Kiến trúc mục tiêu

## 1. Nguyên tắc

1. CDN phục vụ mọi nội dung tĩnh lớn; VPS/API không proxy audio.
2. Client chịu trách nhiệm cho phát audio, Hanzi Writer và phân tích pitch.
3. Server là nguồn dữ liệu chuẩn cho tài khoản, tiến độ và kết quả.
4. Offline-first: thao tác học được lưu cục bộ, đồng bộ lại bằng operation ID.
5. AI luôn đi qua gateway phía server để kiểm soát quota, chi phí và dữ liệu.
6. Nội dung có version, có review, publish và rollback.
7. Không dùng WebSocket nếu chưa có yêu cầu sản phẩm thực sự cần realtime hai chiều.

## 2. Sơ đồ logic

```text
Browser/PWA
  |-- HTTPS --> CDN
  |              |-- JS/CSS/HTML
  |              |-- lesson JSON
  |              |-- audio/images/character data
  |
  |-- HTTPS --> Load Balancer / Reverse Proxy
                  |-- API instance A
                  |-- API instance B
                        |-- Connection pooler --> PostgreSQL
                        |-- Redis (cache/rate limit/short jobs)
                        |-- Object storage signed upload
                        |-- Queue/worker --> AI provider
                        |-- Event pipeline --> analytics warehouse

Admin CMS --> API --> content versioning --> object storage/CDN purge
Monitoring <-- frontend errors, API metrics, DB metrics, AI usage, CDN logs
```

## 3. Thành phần

### 3.1 Frontend/PWA

- Course catalog và lesson player.
- Exercise engine dùng schema ổn định.
- Audio player có range request, preload có kiểm soát.
- Speaking/handwriting chạy cục bộ khi có thể.
- IndexedDB chứa queue đồng bộ offline; không dùng `localStorage` làm nguồn dữ liệu chính.
- Service Worker cache app shell và bài người dùng chủ động tải.
- Feature flag và remote config cho rollout.

### 3.2 API

Các domain API tối thiểu:

- Identity/profile.
- Enrollment/course access.
- Progress và completion.
- Exercise attempts và question responses.
- SRS state.
- Game scores.
- HSK mock exams.
- Content delivery metadata.
- AI quota/feedback.
- Admin/CMS.
- Support/content issue reporting.

API phải stateless để có thể chạy nhiều instance. Mọi request ghi cần `idempotency_key` hoặc `operation_id` để tránh ghi trùng khi client offline retry.

### 3.3 Database

Nhóm bảng đề xuất:

```text
users, profiles, sessions
courses, books, lessons, lesson_blocks, content_versions
questions, question_options, learning_objectives
enrollments, lesson_progress, block_progress
attempts, attempt_answers
srs_items, srs_reviews
game_results, mock_exam_results
ai_usage, ai_feedback
content_issues, audit_logs
```

Không đưa analytics clickstream khối lượng lớn vào cùng database giao dịch. Chỉ lưu sự kiện nghiệp vụ cần cho trải nghiệm; telemetry chi tiết chuyển sang hệ thống analytics.

### 3.4 Object storage và CDN

- Audio, ảnh, JSON xuất bản và character data nằm ở object storage.
- Tên file có content hash; cache immutable 1 năm.
- Manifest/content metadata có TTL ngắn hơn để nhận version mới.
- Signed URL chỉ dùng cho nội dung private hoặc upload của người học.
- CDN hỗ trợ range request cho MP3 và cache hit mục tiêu >= 95%.

### 3.5 Redis/queue

Redis dùng cho:

- Rate limit.
- Cache metadata nóng.
- Distributed lock ngắn hạn.
- AI quota counter.
- Queue nhỏ nếu stack cho phép.

Không dùng Redis làm nơi lưu tiến độ duy nhất.

### 3.6 AI gateway

- Xác thực user và entitlement.
- Kiểm tra quota theo user/IP/gói thuê bao.
- Giới hạn input, ảnh và timeout.
- Chọn model ở server, không cho client tự chọn.
- Validate JSON schema đầu ra.
- Log latency, token, cost và mã lỗi; không log dữ liệu nhạy cảm quá mức.
- Circuit breaker và fallback sang chấm tự động.

### 3.7 Observability

- Frontend error tracking kèm release/content version.
- API structured logs có trace ID.
- Metrics: RPS, latency, error, saturation.
- Database: CPU, connection, query latency, lock, replication lag.
- CDN: hit ratio, egress, 4xx/5xx.
- AI: request, success, timeout, token và cost/user.
- Alert có owner và runbook.

## 4. Luồng đồng bộ tiến độ

```text
1. User hoàn thành hoạt động.
2. Client ghi local event vào IndexedDB với operation_id UUID.
3. UI cập nhật ngay theo optimistic state.
4. Sync worker gửi batch event lên API.
5. Server transaction kiểm tra operation_id và ghi một lần.
6. Server trả canonical state/version.
7. Client đánh dấu event đã đồng bộ.
```

Quy tắc xung đột:

- Completion: `false -> true`, không tự quay lại false.
- Best score: lấy giá trị lớn nhất.
- Attempts: append-only theo attempt ID.
- SRS: dùng review event; server tái tính lịch theo thứ tự thời gian.
- Draft: last-write-wins có cảnh báo khi sửa từ hai thiết bị.

## 5. Mở rộng sau 1.000 CCU

- API scale ngang bằng nhiều instance.
- Read replica chỉ thêm khi đo được DB read bottleneck.
- Tách worker AI khỏi API khi hàng đợi tăng.
- Partition attempts/events khi bảng đủ lớn, không làm sớm.
- WebSocket/pub-sub chỉ thêm cho lớp học live, presence hoặc dashboard giáo viên realtime.

