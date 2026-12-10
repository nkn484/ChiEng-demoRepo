# KIẾN TRÚC HỆ THỐNG HIỆN TẠI
## Hán ngữ tự học · ChiEng

Tài liệu kỹ thuật phục vụ review, cấu hình và bàn giao.

Phiên bản tài liệu: 1.0 · Ngày: 10/12/2026 (Việt Nam).
Repository: nkn484/ChiEng-demoRepo.
Mốc nền của checkout: 27591fc58f5842235222de7d49adb8314b85a892; tài liệu mô tả cả thay đổi mới đi kèm trong cùng commit, không chỉ mốc nền.

Trạng thái: bản phát triển có thể chạy thử và có kiểm thử tự động. Chưa hoàn thành toàn bộ tiêu chí nghiệm thu của kế hoạch 18 sprint; chưa chứng minh khả năng phục vụ 1.000 người dùng đồng thời.

Phân biệt ba mức: (1) code đã có và đã kiểm thử cục bộ; (2) adapter/cấu hình đã có nhưng chưa xác minh dịch vụ thật; (3) khả năng mới nằm trong kế hoạch. Các bảng bên dưới giữ rõ sự phân biệt này.

Tài liệu không chứa mật khẩu, API key, session cookie hoặc thông tin xác thực thực tế. Tất cả giá trị cấu hình nhạy cảm phải được cấp qua môi trường vận hành.

## Nội dung

1. Tổng quan và sơ đồ hệ thống
2. Cấu trúc mã nguồn và frontend
3. API và bảo mật phiên làm việc
4. Cơ sở dữ liệu và tính nhất quán
5. Nội dung học, media và phiên bản
6. Offline và đồng bộ tiến độ
7. Bài tập, SRS, trò chơi và thi thử
8. CMS và quy trình xuất bản
9. AI, SMTP và object storage
10. Danh mục cấu hình môi trường
11. Chạy local, container và production
12. Kiểm thử, vận hành và giới hạn

<!-- pagebreak -->
# 1. Tổng quan và sơ đồ hệ thống

Hệ thống sử dụng kiến trúc modular monolith: một tiến trình Node.js phục vụ API, các domain nghiệp vụ và các tệp frontend được cho phép. Frontend được tổ chức thành ES modules và đóng gói bằng Vite. Các chức năng học được chuyển từ demo sang module riêng, đồng thời giữ lớp tương thích để giảm hồi quy.

![Sơ đồ kiến trúc hiện tại](architecture.png)

## Hai chế độ dữ liệu

| Chế độ | Cách hoạt động | Phạm vi sử dụng |
|---|---|---|
| Local | PGlite chạy PostgreSQL qua WASM, dữ liệu tại .local/db | Phát triển, review, kiểm thử; không dùng để suy ra HA |
| PostgreSQL server | Thư viện pg, pool tối đa 10 connection/tiến trình | Production hoặc CI tích hợp có DATABASE_URL |
| Redis | ioredis và Fastify rate-limit | Bộ đếm giới hạn request dùng chung; không phải nơi lưu tiến độ |

Browser dùng cùng origin với API. Trong cấu hình mặc định, API và giao diện cùng nghe port 3001. Service Worker giữ app shell/nội dung học; IndexedDB giữ hàng đợi ghi. Web Worker xử lý pitch để giảm tải main thread. Không có WebSocket hoặc dịch vụ microservice riêng trong code hiện tại.

SMTP, AI provider và S3 là adapter tùy chọn. Khi chưa cấu hình, các chức năng liên quan báo chưa sẵn sàng; luồng học cơ bản vẫn hoạt động. Code production yêu cầu PostgreSQL, Redis và HTTPS APP_ORIGIN, nhưng không tự cấp các dịch vụ này.

Nguồn: server/index.mjs, server/app.mjs, server/db.mjs, src/main.js, sw.js.

<!-- pagebreak -->
# 2. Cấu trúc mã nguồn và frontend

| Đường dẫn | Trách nhiệm |
|---|---|
| index.html; src/main.js | HTML shell, bootstrap session, chọn fallback bằng ?legacy=1 |
| src/legacy-runtime.js | Ghép các domain, state chung còn lại, route hash, xử lý tương thích |
| src/modules/lesson.js; audio.js | Catalog/bài học, các block, TOC, audio và điều khiển phát |
| exercise-engine.js; practice.js | Bài tập, luyện nói/viết và các hành vi giữ từ demo |
| pinyin.js; games.js; hsk.js | Phát âm, sáu trò chơi, HSK và SRS phía giao diện |
| api.js; sync.js | HTTP cùng origin, CSRF header, IndexedDB queue, retry |
| platform.js; review-tools.js | Tài khoản, CMS, offline, bài thi đồng bộ, AI và thống kê |
| speaking.js; workers/pitch.js | Chuyển phân tích pitch sang worker; timeout và giới hạn thời lượng |
| src/styles/app.css | Design tokens, theme, layout responsive và sửa contrast |
| legacy.html | Bản demo nguyên gốc; không có backend sync mới |

## Routing và đóng gói

Route bài học có dạng /#/b1/1. Chỉ số cuối là vị trí trong mảng bài của demo, không phải luôn bằng số bài: b1 có phần nhập môn ở index 0; các quyển khác không có. Runtime lắng nghe hashchange để cập nhật màn hình và giữ deep link.

npm run build thực hiện importer rồi Vite build, tạo dist/; tiếp theo copy media, dữ liệu, vendor và các tệp cần cho fallback/offline. Hanzi Writer vẫn là classic script cùng origin, được copy thay vì chuyển thành ES module. Cảnh báo Vite về classic script này không đồng nghĩa thiếu thư viện trong artifact.

Các domain chuyển từ demo nhận dependency qua accessor. Cách này bảo toàn mutable state nhưng vẫn còn coupling; chưa phải toàn bộ UI đã viết lại thành component độc lập. ESLint áp dụng cho code platform mới; các domain chuyển nguyên được xác minh chủ yếu qua build và browser regression.

## Chạy hiển thị

Guest học và lưu trên thiết bị. Tài khoản có các nút đăng nhập, nhập tiến độ cũ, tải dữ liệu và xóa tài khoản. Các công cụ quản trị vẫn được server kiểm tra role kể cả khi client hiển thị nút CMS.

<!-- pagebreak -->
# 3. API và bảo mật phiên làm việc

API Fastify đặt dưới /api. Zod kiểm tra dữ liệu đầu vào; body tối đa 256 KiB. Request lỗi schema trả 400; lỗi dịch vụ nội bộ trả thông báo tổng quát cùng request ID. Log ghi route, status, thời gian xử lý và request ID, tránh ghi query URL reset hoặc payload bài viết.

| Nhóm | Endpoint tiêu biểu | Quyền truy cập |
|---|---|---|
| Hệ thống/nội dung | GET /api/health; /api/content; /api/content/:id | Công khai |
| Identity | POST /api/auth/register, login, forgot, reset | Công khai, có rate limit |
| Session/profile | GET /api/auth/me; POST refresh, logout; PATCH /api/profile | Session phù hợp; profile/refresh cần đăng nhập |
| Học tập | /api/progress/sync; /api/attempts; /api/srs; /api/games; /api/exams | Người dùng đăng nhập, dữ liệu theo session |
| Quản trị | /api/cms/*; /api/analytics; /api/admin/retention | Role editor/reviewer/admin theo từng thao tác |
| Quyền riêng tư | GET /api/privacy/export; DELETE /api/privacy/account | Chỉ tài khoản hiện tại |

## Mật khẩu, session và CSRF

Mật khẩu dài 12–128 ký tự, được băm bằng scrypt, salt ngẫu nhiên; so sánh bằng timingSafeEqual. Session token ngẫu nhiên 32 byte, DB lưu SHA-256 token; cookie session có HttpOnly, SameSite=strict, path=/, thời hạn 7 ngày. Secure chỉ bật khi NODE_ENV=production. Refresh thay token; logout xóa session; reset mật khẩu thu hồi toàn bộ session của tài khoản.

Token reset có thời hạn 15 phút, dùng một lần. Không có xác minh email hoàn chỉnh trong release hiện tại. SMTP cần cấu hình mới gửi được thư.

Request ghi từ browser phải có Origin đúng APP_ORIGIN; Sec-Fetch-Site=cross-site bị từ chối. Với session đã xác thực, client phải gửi X-CSRF-Token. Identity lưu offline chỉ dùng để chọn vùng dữ liệu cục bộ; server vẫn xác thực cookie cho mọi tài nguyên.

## Giới hạn và header

API mặc định giới hạn 300 request/phút theo cơ chế plugin; register 10/giờ, login 10/phút, forgot 5/giờ, AI 10/phút. Static asset không tiêu thụ ngân sách API. Local có thể dùng bộ đếm trong tiến trình; production yêu cầu Redis dùng chung. Khi đặt sau proxy, cần cấu hình trust đúng topology để địa chỉ client không bị hiểu sai.

Header gồm nosniff, same-origin referrer policy, frame denial, CSP và Permissions-Policy. Production bật HSTS một năm. CSP app mới cho executable script cùng origin; style inline còn cần cho renderer cũ. legacy.html có ngoại lệ unsafe-inline cho script demo; vì vậy không nên xem fallback là bề mặt bảo mật tương đương app mới.

<!-- pagebreak -->
# 4. Cơ sở dữ liệu và tính nhất quán

Schema hiện ở migrations/001.sql. Với PostgreSQL server, khởi tạo schema nằm trong transaction và dùng advisory lock 484001 để tránh hai tiến trình cùng thực hiện DDL. Đây chưa phải một framework migration version/checksum hoàn chỉnh; thay đổi schema tương lai cần kế hoạch migration rõ ràng.

| Bảng/nhóm | Dữ liệu chính và ràng buộc |
|---|---|
| users | Email unique, password hash, role, profile JSONB |
| sessions; reset_tokens | Token đã băm, user FK, expiry; xóa theo user |
| operations | Khóa ghép user_id + id; payload để phát hiện retry khác nội dung |
| progress | Khóa user_id + lesson_id; canonical state JSONB |
| attempts | Khóa user_id + id; content version, question ID, answer, seed, score |
| reviews | Review SRS; index theo user/item/time |
| games | Kết quả luyện tập theo user/id; score 0–100 |
| exams | Question IDs, answers, expiry, submitted_at, score |
| drafts; publications; settings | Bản nháp, revision/status, phiên bản bất biến, pointer xuất bản |
| audit; events; ai_usage | Nhật ký quản trị, telemetry giới hạn schema, quota AI/ngày |
| uploads | Metadata object, kích thước, MIME, trạng thái quarantine |
| deletion_tombstones | Dấu vết user đã xóa phục vụ kế hoạch restore |

## Transaction và retry

Progress batch tối đa 20 operation. Server khóa row user, kiểm tra operation ID, rồi hợp nhất completion và giữ điểm cao nhất. Retry cùng ID/cùng nội dung không ghi lặp; ID đã tồn tại với nội dung khác trả 409. Hai thiết bị được tuần tự hóa ở transaction để tránh ghi đè completion.

Attempt lưu append-only và chấm ở server từ phiên bản câu hỏi đã chọn. Các endpoint SRS/game cũng chống ghi lặp theo ID và phát hiện một số xung đột payload. Không coi idempotency là đảm bảo chống gian lận: đây là ứng dụng tự học, một số điểm tiến độ/game do client báo.

## Vòng đời dữ liệu

Retention job xóa session/reset token hết hạn, events quá 90 ngày, attempts quá 12 tháng, audit quá 12 tháng. Xóa tài khoản dựa trên FK cascade và ghi tombstone; không tự xóa mọi bản sao trong backup/object storage. Quy trình replay tombstone khi restore chưa hoàn thiện.

PGlite local chỉ nên được một tiến trình dùng cùng thư mục tại một thời điểm. Dừng API local trước khi chạy CLI quản trị mở cùng DB. PostgreSQL server dùng pool tối đa 10 kết nối/instance; khi chạy nhiều replica phải cộng tổng pool để cấp connection budget.

<!-- pagebreak -->
# 5. Nội dung học, media và phiên bản

Nguồn gốc là data/js, audio, pics và lib trong repository. Importer chạy các gói JS tin cậy của repo trong Node VM để lấy window.__HD; Node VM không phải sandbox bảo mật cho nội dung tùy ý do người dùng tải lên.

| Thành phần đo được | Quy mô |
|---|---|
| Sơ cấp | 4 quyển, 40 bài + 1 phần mở đầu, 816 block ở baseline |
| Câu hỏi lesson chuẩn hóa | 1.666 câu hỏi |
| Asset trong manifest | 452: 217 audio, 206 ảnh, 28 gói dữ liệu JS, 1 vendor library |
| HSK | Giữ trong datasets cùng character/pitch/TTS; không cộng vào số câu hỏi lesson trên |

Importer tạo content/catalog.json và content/versions/<version>.json. Version là 24 ký tự đầu SHA-256 của payload chuẩn hóa. Lesson ID dạng b1-1; block/question thêm hậu tố vị trí. ID hiện phụ thuộc index, vì vậy chèn/xóa/reorder block có thể thay ID; content version giúp phân biệt nhưng chưa có hệ thống ID tác giả độc lập cho mọi nội dung.

Catalog và archive là file generated, không commit; phải tạo bằng npm run content:import hoặc npm run build. Khi phát hành cập nhật nội dung, phải giữ archive cũ nếu còn attempt cần tái chấm. Một checkout sạch tự build chỉ sinh version hiện tại, không tự tải lại tất cả archive lịch sử.

## Phục vụ và CDN

Local API phục vụ asset theo whitelist thư mục; không expose root repo, .git, server source hoặc DB local. MP3 hỗ trợ Range và được smoke test trả 206. Cache static thông thường là một giờ, src không cache theo cấu hình này; API dùng no-store.

scripts/publish-content.mjs mặc định dry-run. Chỉ khi thêm --publish và có S3_BUCKET mới upload: mỗi object có key prefix version, SHA-256 checksum, Cache-Control immutable một năm; manifest TTL 60 giây được ghi sau cùng. Code này chưa có bằng chứng đã chạy với bucket/CDN thật.

Đổi origin media sang CDN cần cấu hình CSP/CORS tương ứng, xác minh Range/206, cache key và chi phí egress. Code giao diện hiện vẫn sử dụng URL tương đối cùng origin; việc có publisher không có nghĩa mọi asset đã tự chuyển sang CDN.

<!-- pagebreak -->
# 6. Offline và đồng bộ tiến độ

Có ba vùng lưu khác nhau: localStorage giữ state UI/tiến độ cục bộ; IndexedDB giữ hàng đợi write; Cache Storage giữ tệp học. Không dùng Service Worker để cache API có dữ liệu người dùng.

| Kho dữ liệu | Key/phạm vi | Ý nghĩa |
|---|---|---|
| Guest localStorage | hanyu.* | Giữ tương thích tiến độ demo cũ |
| Account localStorage | chieng.user.<id>.* | Tách state cục bộ theo tài khoản |
| Offline identity | chieng.offline-identity | ID/profile không phải secret; không cấp quyền server |
| IndexedDB | chieng-sync, store queue | Mỗi job có id và userId |
| Cache Storage | chieng-shell-*; chieng-content-* | Shell và nội dung version/scope |

## Luồng ghi

1. UI ghi state cục bộ rồi phát sự kiện học. Với tài khoản, client đưa operation có UUID vào IndexedDB.
2. Sync kiểm tra mạng và owner; trước khi gửi sẽ xác minh lại session qua /api/auth/me.
3. Gửi progress theo batch tối đa 20; các job attempt/SRS/game/event có endpoint riêng.
4. Chỉ xóa queue item đã được server xác nhận; áp canonical progress trở lại local state.
5. Lỗi mạng giữ hàng đợi và retry backoff từ một giây, tối đa 60 giây. Các lời gọi sync đồng thời chờ batch đang chạy.

Việc reload offline giữ identity cục bộ để không rơi sang guest và bỏ lỡ queue. Khi mạng trở lại, session khác owner không được dùng để gửi nhầm dữ liệu. Kiểm thử hồi quy đã bao gồm tình huống đăng nhập → offline → reload → online → đồng bộ.

## Download và cập nhật

Người dùng chọn bài/gói trước khi ngắt mạng. Gói theo bài hiện tải dữ liệu dùng chung và audio theo quyển cùng ảnh, nên lớn hơn riêng một lesson. Khi có checksum manifest, SW kiểm SHA-256 trước lưu. Cache chỉ được dùng làm gói hoàn chỉnh sau khi ghi marker /__complete; gói cũ được giữ cho đến khi xóa.

Fetch ưu tiên mạng, khi lỗi mới tìm cache. SW xử lý range đơn bytes=start-end từ audio cached để phục vụ offline. Chưa hỗ trợ mọi dạng multipart/suffix range, chưa có UX thông báo nâng phiên bản toàn diện hay kiểm soát quota storage sâu. Browser có thể tự thu hồi cache; người dùng cần tải lại nếu dung lượng bị thu hồi.

<!-- pagebreak -->
# 7. Bài tập, SRS, trò chơi và thi thử

## Bài học và bài làm

Domain lesson/audio giữ khả năng đọc, nghe, từ mới, grammar, dialog, preferences pinyin/dịch và completion của demo. Server cung cấp API lưu attempt với question ID, content version, answer và seed; điểm chấm từ câu hỏi thay vì nhận trực tiếp score của attempt.

Client bắt thao tác chấm bài để xếp câu trả lời vào queue. Tuy nhiên việc chuẩn hóa pinyin, câu trả lời có prefix/suffix và một số biến thể bài tập cần đối chiếu thêm với engine legacy. Không nên kết luận mọi quy tắc chấm đã hoàn toàn tương đương chỉ từ kiểm thử hiện tại.

## SRS và game

Lịch SRS được tính lại từ review event, dùng interval/ease/repetition và thời điểm server ghi nhận. Có giới hạn 200 review/ngày theo timezone trong profile; mặc định Asia/Ho_Chi_Minh. Duplicate review không tăng lượt. Review phát sinh offline hiện chưa mang đầy đủ thời điểm gốc cho replay lịch chính xác theo thời gian người học thao tác.

Sáu game được giữ: ghép đôi, bóng bay, bắt thanh, đúng/sai, dựng câu, điền chỗ trống. Server lưu kết quả/retry protection và thống kê best/count. Score game do client báo; chưa có anti-cheat cho leaderboard thương mại.

## Thi thử

API exam chọn tối đa 20 câu theo lesson và seed, thời hạn 30 phút. Người học có thể lưu answers, mở lại và nộp; khi hết hạn, server chấm từ answers đã lưu. Sau khi nộp không thay score bằng lần submit khác. Truy cập exam của user khác trả không tìm thấy.

HSK vocab/grammar/chars/SRS/mock exam vẫn có trong domain HSK. Exam đồng bộ mới là lesson exam; chưa migration đầy đủ section rule, HSK resume policy và skill breakdown lên server.

## Luyện nói

Pitch analyzer chuyển sang Web Worker, giới hạn bản ghi phân tích 60 giây và timeout 15 giây. Có file audio fallback, noise estimation và cơ chế microphone của browser từ demo. Nhận dạng giọng nói có consent riêng trong phiên; AI có consent riêng khi gửi. Kiểm thử pitch hiện dùng silence và tone tổng hợp 220 Hz; chưa thay thế corpus giọng thật hoặc kiểm thử thiết bị Android/iOS.

<!-- pagebreak -->
# 8. CMS và quy trình xuất bản

CMS hiện là MVP cho tài liệu text theo quyển. Schema gồm title, book b1–b4 và 1–200 block; block có ID không trùng, type và text. Chưa có trình biên tập trực quan toàn bộ course/book/lesson/question/HSK tree.

| Role | Khả năng hiện có |
|---|---|
| learner | Học và quản lý dữ liệu cá nhân |
| editor | Đọc/tạo/sửa bản nháp, gửi review, xóa draft; xin URL upload |
| reviewer | Các thao tác biên tập và publish/rollback, xem audit |
| admin | Quản trị nội dung, analytics và retention endpoint |

Không có tài khoản admin mặc định. Sau khi tạo tài khoản bình thường, người vận hành được ủy quyền chạy node scripts/admin.mjs EMAIL ROLE. Đây là CLI trực tiếp vào DB, không phải self-service UI cấp quyền. Khi dùng PGlite, dừng API trước khi chạy CLI cùng DB.

## State machine

Draft → review → published. Mỗi lần sửa tăng revision; PUT phải cung cấp revision đã đọc để phát hiện xung đột. Chỉ draft chưa review mới được xóa. Publish cần reviewer/admin và trạng thái review; transaction tạo publication theo hash, cập nhật pointer settings và ghi audit. Rollback đổi pointer sang version đã tồn tại và ghi audit.

Publication mới xuất hiện như nội dung bổ sung trong UI. Cơ chế này chưa thay thế toàn bộ catalog lesson baseline; không nên hiểu việc publish CMS text là cập nhật hoàn chỉnh mọi lesson player/assessment.

## Upload

POST /api/cms/uploads chỉ nhận metadata JPEG/PNG/MP3, khai báo từ 1 byte đến 20 MiB. S3 trả URL PUT có hạn 300 giây, key quarantine/<uuid>. Sau upload, endpoint complete so sánh ContentLength và ContentType với metadata; mismatch sẽ xóa object và báo lỗi.

Object hợp lệ metadata chuyển pending_scan. Chưa có scanner/promote public tích hợp, chưa đảm bảo nội dung binary chỉ bằng kiểm tra MIME khai báo, và chưa có pipeline publish media hoàn chỉnh. Không đưa bucket quarantine ra public chỉ để bỏ qua bước này. UI upload và chỉnh sửa nội dung phong phú vẫn là phần cần hoàn thiện.

<!-- pagebreak -->
# 9. AI, SMTP và object storage

## AI gateway

Server cần AI_ENDPOINT, AI_API_KEY và AI_MODEL; endpoint phải HTTPS. Adapter dùng giao thức chat-completions tương thích, yêu cầu JSON output, max_tokens=1000. Client không nhận API key. Mỗi request cần đăng nhập và consent=true; hỗ trợ task feedback, translation, composition, handwriting.

Input text tối đa 4.000 ký tự; image tùy chọn JPEG/PNG base64 tối đa 180.000 ký tự; UI giới hạn file khoảng 130 KB để phù hợp body limit. Output phải có feedback tối đa 8.000 ký tự và score 0–100 hoặc null. Timeout 15 giây. Lượt dùng tính nguyên tử trong DB theo user/ngày UTC, ngoài rate limit 10/phút.

AI_DAILY_QUOTA mặc định 0: không bật dù đã có key. Lượt được trừ trước khi gọi provider, nên request provider lỗi vẫn tiêu thụ quota hiện tại. Chưa có circuit breaker, tính phí token chi tiết hay dashboard cost đầy đủ. Không mô tả các mục này là đã hoàn thành. Điểm ảnh cố định 80 đã bỏ trong app mới; fallback legacy.html vẫn giữ snapshot demo gốc.

## SMTP

SMTP_URL và MAIL_FROM bật Nodemailer adapter. Link reset được tạo từ APP_ORIGIN và token một lần. Khi bật SMTP, phải khai báo APP_ORIGIN rõ ràng cả ở local; adapter đọc trực tiếp biến này, không dùng giá trị fallback origin của API. Kiểm tra TLS/xác thực SMTP, tên miền gửi và khả năng phát thư với provider thật trước sử dụng.

## Object storage

S3_BUCKET bật adapter. S3_REGION mặc định auto; S3_ENDPOINT tùy provider; S3_FORCE_PATH_STYLE=true cho nhà cung cấp cần path-style. AWS SDK lấy credential từ cơ chế tiêu chuẩn, thường gồm AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY và AWS_SESSION_TOKEN nếu credential tạm thời.

Cần bucket CORS cho origin UI khi dùng signed PUT. CSP connect-src của app hiện chỉ self; vì vậy upload trực tiếp đến origin S3 khác còn cần cập nhật policy trước tích hợp end-to-end. Publisher CDN là script vận hành riêng; không có bằng chứng dịch vụ S3/CDN thật đã được cấp hoặc đã publish.

<!-- pagebreak -->
# 10. Danh mục cấu hình môi trường

File .env.example là hướng dẫn, không tự được nạp bởi npm start. Dùng biến do launcher inject hoặc node --env-file=.env server/index.mjs. Không commit .env; chỉ commit ví dụ không có secret.

| Biến | Mặc định / điều kiện | Ý nghĩa |
|---|---|---|
| NODE_ENV | Không đặt ở local | Giá trị production bật Secure cookie/HSTS và yêu cầu DB/Redis/HTTPS |
| PORT | 3001 | Cổng API + frontend, bind 0.0.0.0 |
| APP_ORIGIN | http://localhost:<PORT> ở API | So khớp Origin; production bắt buộc HTTPS; SMTP cần giá trị explicit |
| DATA_DIR | .local/db | Thư mục PGlite khi không có DATABASE_URL |
| DATABASE_URL | Không đặt ở local | DSN PostgreSQL; có thể chứa secret; production bắt buộc |
| REDIS_URL | Không đặt ở local | Rate limit dùng chung; production bắt buộc |
| SERVE_DIST | Chỉ bật khi bằng 1 | Phục vụ dist/; phải build trước |
| TRUST_PROXY | false | Chỉ nhận giá trị loopback để tin proxy loopback |
| SMTP_URL; MAIL_FROM | Chưa bật | Transport SMTP và địa chỉ gửi; URL có thể chứa credential |
| AI_ENDPOINT; AI_MODEL | Chưa bật | Endpoint HTTPS chat-completions và model phía server |
| AI_API_KEY | Secret, chưa có mặc định | Chỉ dùng trong Authorization server → provider |
| AI_DAILY_QUOTA | 0 | Số lượt AI/user/ngày; 0 tắt |
| S3_BUCKET; S3_REGION | Bucket trống; region auto | Chọn bucket/region của adapter |
| S3_ENDPOINT | SDK mặc định | Endpoint riêng nếu dùng S3-compatible |
| S3_FORCE_PATH_STYLE | false | Bật khi chuỗi bằng true |
| AWS_ACCESS_KEY_ID; AWS_SECRET_ACCESS_KEY | Secret qua SDK credential chain | Quyền tối thiểu cho object cần thiết |
| AWS_SESSION_TOKEN | Tùy credential tạm thời | Không bắt buộc với credential dài hạn |

## Biến dành cho công cụ, không phải runtime UI

| Biến | Nơi dùng |
|---|---|
| POSTGRES_PASSWORD | Compose nội suy DSN và tạo PostgreSQL; cần URL-encode nếu password chứa ký tự đặc biệt trong DSN |
| TEST_DATABASE_URL | Node suite chạy trên DB test riêng; không trỏ vào production |
| CHROMIUM_PATH | Python Playwright dùng executable cài sẵn |
| ALLOW_LOAD_SEED; LOAD_USERS | Seed load test có chủ đích; 1–2.000 user, từ chối NODE_ENV=production |
| BASE_URL; MEDIA_ORIGIN; PROFILE; SESSIONS_FILE | K6 chọn đích API/media, profile tải và file session test |
| RESTORE_DATABASE_URL | DB rỗng dành cho restore drill; không dùng DB production |

<!-- pagebreak -->
# 11. Chạy local, container và production

## Local phục vụ review

Yêu cầu Node.js 24+, npm; Python 3.12/Playwright/Chromium chỉ cần cho browser tests. Sau khi clone checkout:

```sh
npm ci
npm run content:import
npm start
```

Mở origin http://localhost:3001 trên máy chạy server. Nếu browser truy cập bằng tên miền hoặc port forwarding khác, APP_ORIGIN phải khớp origin thực tế. Local không cần database server, Redis hoặc secret để thử đăng ký và học. Thư mục .local chứa dữ liệu cần giữ; không xóa bằng git clean -fdx nếu muốn giữ tài khoản.

```sh
npm run build
SERVE_DIST=1 npm start
```

Đoạn trên phục vụ artifact dist để kiểm tra release build; không tự chuyển NODE_ENV sang production. Học offline qua Service Worker cần secure context: localhost được browser hỗ trợ, truy cập remote nên dùng HTTPS.

## Container và staging

Dockerfile dùng multi-stage node:24-bookworm-slim; build npm ci/Vite rồi prune dev dependencies. Runtime chạy user node, port 3001, SERVE_DIST=1, NODE_ENV=production. Healthcheck gọi /api/health mỗi 30 giây, timeout 5 giây. Endpoint kiểm DB và trả contentVersion; chưa kiểm Redis, SMTP, S3 hoặc AI.

Compose có một API, PostgreSQL 17 và Redis 7-alpine. API publish 127.0.0.1:3001 để reverse proxy truy cập; DB giữ persistent volume. Redis dùng maxmemory 128 MB, noeviction. Compose mẫu không khai báo giới hạn CPU/RAM cho API/DB, không tự cấu hình certificate, managed backup hay HA.

Proxy Nginx mẫu chuyển request về 127.0.0.1:3001, đặt Host/X-Forwarded-Proto/X-Forwarded-For, body limit 256k. TRUST_PROXY=loopback chỉ đúng khi địa chỉ peer thực tế là loopback; proxy/container khác cần code/config trust phù hợp, không bật tin mọi proxy theo suy đoán.

## Production mục tiêu, chưa triển khai

Kiến trúc đề xuất trong docs/architecture/03-vps-deployment-options.md gồm ≥2 API replica, mỗi replica tham chiếu 4 vCPU/8 GiB; managed PostgreSQL tham chiếu 4 vCPU/16 GiB/100 GiB + PITR; Redis 1–2 GiB; object storage khoảng 50 GiB + CDN. Đây là dự toán thiết kế, không phải tài nguyên đã provision hoặc sizing đã benchmark. Worker AI tách riêng/LB/warehouse chưa có deployment thực tế trong code hiện tại.

<!-- pagebreak -->
# 12. Kiểm thử, vận hành và giới hạn

## Bằng chứng hiện có

| Kiểm tra | Kết quả và giới hạn |
|---|---|
| ESLint | Pass với code platform mới; các domain chuyển nguyên có ngoại lệ lint |
| Node API/domain | 13 test pass: identity/CSRF, isolation, retry/conflict, SRS/game, CMS, exam, reset/quota, pitch, static-rate-limit |
| Playwright | 10 test pass: 4 quyển mẫu, flashcard, preference, account, offline, media range, private-path, axe và owner offline |
| Build | Vite build pass; 21 modules; Hanzi Writer classic script được copy |
| Smoke artifact | Catalog, hash route, lesson, account dialog, API health, Range/206 ở viewport 390px |
| Accessibility | Không còn serious/critical theo axe WCAG2A/AA ở homepage và bài 1 đã test; chưa audit toàn app |

CI GitHub khai báo Node 24, Python 3.12 và PostgreSQL 17 service; chạy npm ci, import, lint, test PGlite, test PostgreSQL, browser tests, build và upload artifact giữ 7 ngày. File session load test và DB local nằm trong .local, bị Git ignore. Việc có workflow không chứng minh CI remote đã chạy thành công; phải xem kết quả trên commit sau push.

## Quan sát và phục hồi

Log structured có request ID/status/latency; events có schema whitelist, funnel và D1/D7 SQL. Chưa có hệ thống metrics exporter, alert channel, cost ledger và CDN dashboard đầy đủ. Nguồn dữ liệu phục vụ quyền riêng tư là API export/delete, retention job và tombstone; chính sách pháp lý cần review riêng.

ops/backup.sh tạo pg_dump custom và kiểm danh mục bằng pg_restore --list. ops/restore-drill.sh từ chối database có bảng public rồi restore vào DB rỗng. Backup mã hóa, lưu ngoài vùng, PITR/WAL và replay tombstone không tự hoàn thành bởi các script này. Chưa có bằng chứng restore đạt RPO ≤5 phút/RTO ≤60 phút.

K6 có smoke/average/stress/spike/soak profiles, đọc catalog, sync/retry progress và range media; chưa mô phỏng đủ hỗn hợp nghiệp vụ hoặc AI outage. Không gọi AI thật để stress test. Rollout config có pilot 50–100 người và các bước 10/25/50/100%; productionApproved=false. Chưa pilot hoặc rollout thật.

## Các phần code còn cần hoàn thiện

CMS course tree/editor phong phú; scanner và promote media; HSK exam section/skill report server; đồng nhất mọi quy tắc chấm legacy; timestamp review offline; UX nâng version/quota storage; AI circuit breaker và đo chi phí; security/accessibility/device audit toàn diện. Các mục này không được đánh dấu hoàn tất chỉ vì nền tảng đã chạy.

## Đọc và tái tạo tài liệu

Tài liệu Word sinh từ docs/current/kien-truc-he-thong.md bằng scripts/export-architecture.py. Nội dung cấu hình được đối chiếu với server/index.mjs, app.mjs, db.mjs, adapters.mjs, migrations/001.sql, sw.js, Dockerfile, ops/compose.yml và workflow CI. Xem docs/delivery/README.md để theo dõi từng sprint; docs/delivery/verification.md lưu bằng chứng kiểm tra trước bàn giao.
