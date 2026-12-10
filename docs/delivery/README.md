# Theo dõi triển khai

Tham chiếu: [kế hoạch 18 sprint](../architecture/05-weekly-sprint-plan.md).
Người dùng đã yêu cầu tiếp tục tự chủ về code, không cần phê duyệt trung gian.
Bảng dưới ghi đúng code hiện có; không đánh đồng với nghiệm thu đầy đủ từng sprint.

| Sprint | Code/đầu ra hiện có | Phần còn lại |
|---|---|---|
| 1 | Scope, NFR, ADR, inventory, CI, risk register | Review cuối bởi chủ dự án |
| 2 | Vite, ES modules/domain boundary, router, tokens, fallback demo | Staging; giảm tiếp phụ thuộc lớp tương thích |
| 3 | Register/login/logout/reset/refresh, profile, CSRF, rate limit | SMTP thật, trải nghiệm xác minh email |
| 4 | Progress API, transaction, IDB queue, import guest, user isolation | Kiểm thử lâu dài nhiều thiết bị/mất mạng |
| 5 | Import 4 quyển/HSK, 1.666 câu hỏi, 452 asset, hash/version, CDN publisher | CDN thật, kiểm tra mọi tham chiếu động và quyền nội dung |
| 6 | Domain lesson/audio, preferences, deep link, completion | Golden paths rộng hơn ngoài bài đại diện |
| 7 | Attempts API, server scoring, seed, retry protection, client queue | Đồng nhất toàn bộ quy tắc chấm legacy/typed input |
| 8 | SW shell/content cache, download/remove, checksum, offline range | UX update version và quota storage sâu hơn |
| 9 | Pitch worker, timeout, file fallback, consent speech | Audio corpus giọng thật, browser/device matrix |
| 10 | Sáu game giữ từ demo; SRS/game API và sync queue | Lịch review offline theo thời điểm gốc; daily-limit UX |
| 11 | HSK domain + lesson timed exam API/resume/timeout | Toàn bộ HSK exam sections/skill report server |
| 12 | CMS text MVP, roles, draft CRUD, signed upload quarantine | Course tree/editor cho mọi block/question; media scan/promote |
| 13 | Review/publish, revision conflict, versions, rollback/audit | Diff trực quan, invalidation CDN tích hợp |
| 14 | Gateway text/image, consent, quota, timeout, output validation, bỏ điểm ảnh cố định ở app mới | Provider thật; circuit breaker/chi phí token chi tiết |
| 15 | Event schema, queue, funnel/retention SQL, dashboard cơ bản | Dữ liệu đối chiếu funnel/retention, CDN/cost metrics đầy đủ |
| 16 | Security headers, authorization tests, export/delete, retention job, axe checks | Audit toàn diện, backup tombstone replay, policy pháp lý |
| 17 | Docker/compose, k6 profiles, backup/restore scripts, build report | Chạy workload đầy đủ 1.000 CCU, failover/PITR và benchmark |
| 18 | Pilot/rollout config và runbook, build artifact | Người dùng pilot, on-call, go/no-go và production rollout |

[Kiến trúc hiện thực và giới hạn](implementation.md) · [Hướng dẫn chạy](../../README.md)

Bằng chứng test mới nhất được ghi trong `verification.md` sau khi hoàn tất vòng kiểm tra.
