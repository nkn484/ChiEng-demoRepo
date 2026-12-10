# ADR baseline

Trạng thái: đề xuất kỹ thuật cho Sprint 2–5; chưa triển khai các dịch vụ tương lai.

## ADR-001 — Frontend vanilla ES modules + Vite

Bối cảnh: `index.html` 329.807 byte gộp CSS, state, DOM, player, exercise, speaking,
games và HSK; dữ liệu đã đóng gói qua `window.__HD`. Không có framework/build hiện tại.

Chọn JS ES modules và Vite cho build/dev ở Sprint 2, giữ CSS/design tokens hiện hữu.
Dùng ESLint, Node test runner cho logic thuần và Playwright cho golden paths.
Không chuyển React ngay: việc thay toàn bộ DOM engine đồng thời migration dữ liệu làm
khó đối chiếu hành vi. Đánh đổi: cần contract module và cleanup event listener rõ ràng.

Boundary: app/router, catalog, lesson, exercise, audio, speaking, handwriting,
games, HSK, persistence, content adapter. Module chỉ gọi API công khai của nhau;
không tạo thêm global state. Dữ liệu content được validate trước render.

## ADR-002 — Backend modular monolith

Chọn Node LTS/TypeScript + Fastify cho API từ Sprint 3, schema validation tại biên;
domain identity/profile, progress, attempts, SRS, content, CMS và AI tách module.
Stateless API, session cookie HttpOnly/Secure/SameSite, CSRF protection cho write,
rotation/revocation và authorization phía server. Ưu tiên provider identity chuẩn;
chốt provider trước triển khai đăng nhập, không tự tạo thuật toán mật mã.

Chưa cần microservices/WebSocket. AI worker có thể tách tiến trình khi có queue.
Bất lợi: phải duy trì boundary bằng kiểm thử và review, không chỉ thư mục.

## ADR-003 — PostgreSQL là nguồn dữ liệu chuẩn

PostgreSQL + transaction + unique operation ID theo user; attempt append-only,
completion monotonic, best score = max. Version content gắn cố định với attempt.
Migration versioned, kiểm thử forward/rollback hoặc roll-forward tương thích.
Redis chỉ dành rate limit/cache/queue; mất Redis không mất tiến độ chuẩn.
IndexedDB giữ queue offline, không dùng localStorage làm database lâu dài.

## ADR-004 — S3-compatible object storage + CDN

Asset công khai có content hash, immutable 1 năm; manifest TTL ngắn, publish atomic.
CDN phải kiểm thử range MP3, CORS, invalidation và cache hit. API không proxy audio.
Upload người học private, signed URL ngắn hạn, kiểm soát type/size/retention.
Chọn nhà cung cấp sau khi có ngân sách và đo latency Đông Nam Á; không tạo tài nguyên
trả phí bằng giả định. Local dùng asset repo để phát triển.

## Migration và rollback

1. Sprint 1: khóa baseline bằng inventory + browser checks.
2. Sprint 2: shell mới opt-in; giữ demo cũ và một đường fallback rõ ràng, không xóa
   `hanyu.*`. Tách module dần, chưa tuyên bố toàn bộ lesson engine đã migration.
3. Sprint 4: export/import local state có version, preview và xác nhận của người học;
   copy trước, không xóa nguồn; operation ID đảm bảo retry-safe.
4. Sprint 5: importer cho `data/js`, validate đủ asset và stable ID/version.
5. Sprint 6–11: migration từng domain; chạy golden paths cả bản mới và cũ.
6. Mỗi release có app/content version và feature flag; rollback app không rollback
   dữ liệu người dùng. Schema phải tương thích release trước trong cửa sổ rollout.

Sơ đồ logic, scale topology và sync flow giữ theo tài liệu kiến trúc 01/03;
đây là cách hiện thực hóa, không thay mục tiêu 1.000 CCU.
