# Kiến trúc code đang chạy

Người dùng đã cho phép tự quyết định kỹ thuật và tiếp tục đến bước code cuối,
không cần dừng xin duyệt từng sprint. Điều này không thay thế nghiệm thu production.

## Runtime

```mermaid
flowchart LR
  UI[ES modules + lesson domains] --> API[Fastify API]
  UI --> Q[IndexedDB queue]
  Q --> API
  UI --> SW[Service Worker + versioned cache]
  UI --> W[Pitch Web Worker]
  API --> PG[PostgreSQL / PGlite local]
  API --> Redis[Shared production rate limit]
  API --> SMTP[SMTP reset adapter]
  API --> AI[AI gateway quota + timeout]
  API --> S3[S3 signed upload quarantine]
```

- `src/main.js`: session bootstrap, fallback flag `?legacy=1`.
- `src/legacy-runtime.js`: app composition/state, route và phần tương thích còn lại.
- `src/modules/{lesson,audio,exercise-engine,practice,pinyin,games,hsk}.js`:
  hành vi học được tách từ demo, dependency truyền qua accessor để giữ đúng mutable state.
- `api`, `sync`, `platform`, `review-tools`, `telemetry`: chức năng tài khoản/nền tảng mới.
- `speaking` + `workers/pitch`: tính pitch ngoài main thread, timeout/giới hạn bản ghi.
- `server/{auth,learning,content,cms,operations,uploads}.mjs`: domain API.
- `migrations/001.sql`: schema additive; PostgreSQL advisory lock khi khởi tạo.
- `scripts/import-content.mjs`: 4 quyển, HSK datasets, ID, manifest và archive version.

ADR cập nhật: dùng JavaScript ES modules + Zod runtime schema cho API, thay đề xuất
TypeScript ban đầu; giảm bước transpile và dùng chung ngôn ngữ với app hiện hữu.
PGlite dùng PostgreSQL thật qua WASM cho local, `pg` dùng DB server cho production.
Không dùng PGlite để tuyên bố khả năng HA hoặc 1.000 CCU.

## Quy tắc dữ liệu

- Session random token chỉ trong cookie HttpOnly; DB lưu SHA-256 token.
- Password dùng scrypt/salt; reset token một lần, 15 phút, thu hồi session khi đổi.
- Mọi tài nguyên học truy vấn theo user từ session, không nhận user ID do client chỉ định.
- Progress khóa theo user trong transaction; operation ID duy nhất; completion lấy hợp,
  điểm tốt nhất lấy max. ID trùng với payload khác trả 409.
- Attempt append-only, server chấm từ câu hỏi/version, giữ seed và câu trả lời.
- IndexedDB queue gắn owner; khi có mạng xác minh lại session trước gửi. Offline identity
  chỉ chọn vùng dữ liệu local, không thay thế xác thực server.
- Legacy `hanyu.*` là dữ liệu guest, tài khoản dùng `chieng.user.<id>.*`.
- SRS server tính lịch từ reviews, giới hạn 200 lượt/ngày theo timezone profile.
- Game score là dữ liệu luyện tập do client báo, không dùng làm bảng xếp hạng có thưởng.
- Nội dung public có đáp án để tự học offline; không phù hợp thi chứng chỉ chống gian lận.

## Những giới hạn cần review

- Một phần app composition/flashcards/final-test vẫn trong lớp tương thích; các domain
  đã tách nhưng chưa phải rewrite toàn bộ UI. Các loại bài giữ hành vi demo.
- CMS hiện là MVP cho bài nội dung text theo quyển, draft/version/publish/rollback;
  chưa có trình biên tập trực quan mọi schema câu hỏi/HSK hay quản lý đầy đủ course tree.
- Upload S3 dừng ở quarantine/pending_scan; chưa tích hợp scanner/promote media public.
- HSK mock exam trong domain cũ giữ hành vi; timed exam đồng bộ mới phục vụ câu hỏi
  lesson đã import. Chưa chuyển toàn bộ section rule/skill breakdown HSK sang server.
- Data importer không thay quyền phân phối nội dung, review đáp án bởi giảng viên.
- Google Fonts optional; bảng browser/mobile và micro thật chưa được nghiệm thu đầy đủ.
- Các adapter SMTP/AI/S3 có code; provider thật, CDN, HA Redis/PostgreSQL và PITR cần
  môi trường được cấp và kiểm thử tích hợp thực tế.
- Chưa chứng minh 1.000 CCU, RPO/RTO, rollout/pilot; không phát hành production tự động.

Các giới hạn này là công việc còn lại, không phải các sprint đã hoàn thành trọn vẹn.
