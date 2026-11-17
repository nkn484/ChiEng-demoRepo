# 05. Kế hoạch Sprint 1 tuần

## 1. Giả định nguồn lực

Kế hoạch 18 tuần giả định team:

- 1 Product Owner.
- 1 Product Designer dùng chung.
- 2 Frontend engineers.
- 2 Backend engineers.
- 1 QA/automation engineer.
- 0,5 DevOps/SRE.
- 1 chuyên gia nội dung/giảng viên tham gia review.

Nếu chỉ có 2-3 kỹ sư tổng cộng, cần giảm scope hoặc kéo dài 1,5-2 lần. Mỗi Sprint có planning đầu tuần, demo/acceptance cuối tuần và retrospective.

## Sprint 1 — Product baseline và architecture runway

Mục tiêu: khóa phạm vi release và baseline kỹ thuật.

Đầu ra:

- User journey, persona và release scope.
- NFR/SLO được duyệt.
- Data inventory và privacy decisions.
- ADR cho frontend, backend, DB, CDN/object storage.
- CI skeleton, coding standard, environments plan.

Nghiệm thu:

- PO ký scope và tiêu chí 1.000 CCU.
- Tech Lead duyệt sơ đồ kiến trúc và migration approach.
- Danh sách rủi ro có owner.

## Sprint 2 — Frontend modular foundation

Mục tiêu: tách app shell khỏi `index.html` monolith.

Đầu ra:

- App shell, routing, design tokens và component baseline.
- Module boundary: lesson, exercise, audio, speaking, HSK.
- Build, lint, unit test và deploy preview.
- Feature flag giữ demo cũ làm fallback.

Nghiệm thu:

- Trang chủ và mở một bài chạy trên staging.
- Bundle/report hiệu năng baseline được ghi lại.

## Sprint 3 — Identity và profile

Mục tiêu: có account, guest và session an toàn.

Đầu ra:

- Sign up/sign in/sign out/forgot password.
- Guest identity và merge flow thiết kế.
- Profile/settings API.
- Authorization test và rate limit login.

Nghiệm thu:

- User A không đọc/sửa dữ liệu user B.
- Session hết hạn và refresh xử lý đúng.

## Sprint 4 — Progress service và offline queue

Mục tiêu: thay `localStorage` bằng sync đáng tin cậy.

Đầu ra:

- Progress schema/API.
- IndexedDB operation queue.
- Idempotency và conflict rules.
- Migration/import tiến độ local hiện có.

Nghiệm thu:

- Offline hoàn thành bài, online lại đồng bộ không mất/duplicate.
- Hai thiết bị giữ best score và completion đúng.

## Sprint 5 — Content schema, storage và CDN

Mục tiêu: đưa content ra khỏi mã giao diện.

Đầu ra:

- Versioned content schema.
- Importer từ `data/js` hiện tại.
- Object storage/CDN, cache headers và manifest.
- Content validation pipeline.

Nghiệm thu:

- Import đủ 4 quyển và HSK.
- Không có broken audio/image reference.
- CDN range request hoạt động.

## Sprint 6 — Lesson player migration

Mục tiêu: chạy đầy đủ nội dung đọc/nghe cơ bản trên kiến trúc mới.

Đầu ra:

- Lesson header, TOC, vocab, grammar, dialog, reading.
- Pinyin/translation preferences.
- Audio player và deep link.
- Progress completion theo block.

Nghiệm thu:

- Golden-path của 4 bài đại diện tương đương demo.

## Sprint 7 — Exercise engine và attempts

Mục tiêu: chấm và lưu lịch sử bài tập.

Đầu ra:

- MCQ, pick, fill, order, listening, reading.
- Question ID, learning objective, attempt/answer schema.
- Review câu sai và best/latest score.
- Randomization có seed.

Nghiệm thu:

- Có thể tái hiện một attempt từ seed/content version.
- Retry không tạo duplicate attempt.

## Sprint 8 — PWA và offline content

Mục tiêu: học được khi mạng yếu/mất mạng.

Đầu ra:

- Service Worker và cache strategy.
- Download/remove bài học offline.
- Storage usage UI và update notification.
- Sync retry/backoff.

Nghiệm thu:

- Bài đã tải mở và phát audio khi offline.
- Content update không làm hỏng cache cũ.

## Sprint 9 — Speaking hardening

Mục tiêu: đưa luyện nói thành tính năng production-safe.

Đầu ra:

- Pitch analysis trong Web Worker.
- Micro calibration/noise warning.
- Audio upload fallback.
- Consent và browser compatibility handling.
- Bộ audio regression test.

Nghiệm thu:

- Không treo UI trên thiết bị mục tiêu.
- Các sample chuẩn cho kết quả trong tolerance đã duyệt.

## Sprint 10 — SRS và trò chơi

Mục tiêu: đồng bộ đầy đủ engagement loop.

Đầu ra:

- Server-backed SRS reviews/state.
- Daily limits và timezone handling.
- Sáu trò chơi, score/stars/attempt history.
- Anti-cheat tối thiểu cho leaderboard nếu có.

Nghiệm thu:

- Lịch SRS nhất quán giữa hai thiết bị.
- Game retry không làm sai số lượt/điểm cao.

## Sprint 11 — HSK và kiểm tra cuối bài

Mục tiêu: migration assessment nâng cao.

Đầu ra:

- HSK vocab/grammar/chars/exam.
- Timed exam, section rules và review.
- Final lesson test có stable IDs.
- Report skill breakdown.

Nghiệm thu:

- Đề thi có resume/timeout policy rõ.
- Điểm có thể tái tính từ answers.

## Sprint 12 — CMS MVP

Mục tiêu: đội nội dung tự quản lý mà không sửa code.

Đầu ra:

- CRUD course/book/lesson/block/question.
- Upload audio/image.
- Preview draft.
- Role editor/reviewer/admin.

Nghiệm thu:

- Editor tạo một bài mới hoàn chỉnh trên staging.
- Không truy cập được CMS nếu thiếu role.

## Sprint 13 — Content workflow và versioning

Mục tiêu: publish an toàn.

Đầu ra:

- Draft -> review -> published.
- Diff, audit log, rollback.
- Automated validation.
- CDN publish/invalidation workflow.

Nghiệm thu:

- Rollback content <= 10 phút.
- Attempt cũ vẫn gắn đúng content version.

## Sprint 14 — AI gateway

Mục tiêu: AI có quota, chi phí và fallback.

Đầu ra:

- Gateway, schema validation và timeout.
- Per-user quota/rate limit.
- Usage/cost dashboard.
- Chấm trả lời, dịch, đoạn văn và ảnh.
- Xóa hard-coded score cho ảnh.

Nghiệm thu:

- Client không chứa secret.
- AI outage không chặn luồng học.
- Vượt quota trả thông báo đúng.

## Sprint 15 — Analytics và product dashboard

Mục tiêu: PO quan sát funnel và chất lượng.

Đầu ra:

- Event taxonomy/versioning.
- Funnel start -> active learning -> completion.
- D1/D7 retention, lesson drop-off, exercise difficulty.
- AI cost/active user và audio/CDN metrics.

Nghiệm thu:

- Dashboard đối chiếu được với dữ liệu test chuẩn.
- Không gửi PII không cần thiết.

## Sprint 16 — Security, privacy và accessibility

Mục tiêu: đóng các gap trước beta lớn.

Đầu ra:

- Threat model và OWASP checklist.
- Security headers/CSP/upload controls.
- Data export/delete và retention jobs.
- Keyboard/screen-reader/color audit.
- Terms/privacy/consent UX.

Nghiệm thu:

- Không còn issue security/accessibility mức critical/high.

## Sprint 17 — Performance, load và disaster recovery

Mục tiêu: chứng minh capacity.

Đầu ra:

- k6 smoke/average/stress/spike/soak suites.
- Browser performance tests.
- Query/index tuning.
- Backup restore drill, failover và runbooks.

Nghiệm thu:

- Đạt toàn bộ NFR 1.000 CCU.
- Restore đạt RPO/RTO.
- Có capacity report và bottleneck list.

## Sprint 18 — Pilot và production launch

Mục tiêu: rollout có kiểm soát.

Đầu ra:

- Pilot 50-100 user thật.
- Content/support/incident operations ready.
- Rollout 10% -> 25% -> 50% -> 100%.
- Go/no-go review và post-launch dashboard.

Nghiệm thu:

- Không có P0/P1 mở.
- Error/cost/performance trong budget.
- Support và on-call nhận bàn giao.

## 2. Milestone

| Milestone | Sprint | Kết quả |
|---|---:|---|
| Technical alpha | 6 | Account + progress + content + lesson cơ bản |
| Internal beta | 11 | Toàn bộ learning loop chính |
| Content operations ready | 13 | CMS, review, publish, rollback |
| Production candidate | 17 | AI, analytics, security, load test đạt |
| General availability | 18 | Pilot và rollout production |

## 3. Scope có thể hoãn nếu thiếu nguồn lực

- Leaderboard realtime.
- Giáo viên/lớp học/tổ chức.
- Social/community.
- Payment/subscription phức tạp.
- Lưu audio dài hạn.
- Microservice split.
- Read replica trước khi có bottleneck.
- Push notification nâng cao.

