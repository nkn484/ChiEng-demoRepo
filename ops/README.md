# Vận hành và release rehearsal

Đây là code/runbook để chạy trong môi trường được cấp; chưa phải bằng chứng production.

## Build và triển khai

1. `npm ci && npm run content:import && npm run check`.
2. Build image bằng `docker build -t chieng:<commit> .`.
3. Cấp HTTPS origin, PostgreSQL và Redis riêng. Xem `.env.example`; chỉ đưa secrets qua
   secret manager, không đóng gói `.env` trong image.
4. `docker compose -f ops/compose.yml up --build -d` dùng topology một máy cho staging.
   Đặt HTTPS reverse proxy theo `nginx.conf`. Set TRUST_PROXY=loopback chỉ khi proxy thật
   chạy loopback; proxy container/network khác cần cấu hình trust được review riêng.
5. Production HA: chạy ≥2 replica API sau LB, PostgreSQL managed/PITR, Redis dùng chung,
   CDN media. Compose mẫu không tự chứng minh HA, RPO hoặc RTO.
6. Kiểm tra `/api/health`, login, bài học, audio range, ghi progress, logout trước rollout.
   Giữ image trước để rollback; schema hiện tại additive, không tự drop dữ liệu.

## Nội dung và CMS

`npm run content:import` tạo catalog, ID, hash, manifest và archive `content/versions/`.
Giữ các archive khi cập nhật nội dung; attempts cũ cần đúng phiên bản để chấm lại.
`node scripts/publish-content.mjs` mặc định dry-run; `--publish` thực sự ghi bucket,
chỉ dùng sau khi cấu hình provider/quyền nội dung. Tệp versioned immutable được upload trước,
manifest TTL 60 giây được upload cuối. Kiểm tra CDN CORS GET/HEAD và Range/206.
CMS có draft/review/publish/rollback và audit. Media upload ở quarantine, chưa public;
phải có bước kiểm tra và duyệt trước khi đưa vào nội dung public.

## Tài khoản quyền cao

Tạo tài khoản bình thường trong UI, sau đó chạy `node scripts/admin.mjs EMAIL ROLE`
ở môi trường tin cậy. Với PGlite cục bộ, dừng API trước khi mở DB bằng CLI rồi khởi động lại;
PostgreSQL server hỗ trợ nhiều kết nối. Không có admin/password mặc định.
SMTP reset, AI và S3 chỉ hoạt động khi cấu hình adapter. AI quota mặc định bằng 0.

## Tải và DR

- Seed dữ liệu riêng: `ALLOW_LOAD_SEED=1 LOAD_USERS=1000 node scripts/seed-load.mjs`.
- K6: `SESSIONS_FILE=../.local/load-sessions.json PROFILE=average BASE_URL=<staging> k6 run ops/load.js`.
  Có smoke/average/stress/spike/soak. Test media dùng MEDIA_ORIGIN nếu có CDN.
  Không chạy với người dùng thật hoặc AI provider thật. Không công bố file session.
- Kịch bản hiện có kiểm tra catalog/progress/retry/media, chưa đủ đại diện toàn bộ hỗn hợp
  speaking/AI/CMS trong runbook kiến trúc; phải bổ sung workload thực tế trước capacity sign-off.
- `ops/backup.sh <file>` tạo/kiểm tra pg_dump; mã hóa và chuyển ra vùng khác bằng hạ tầng.
- `RESTORE_DATABASE_URL=<empty-dr-db> ops/restore-drill.sh <file>` từ chối DB không rỗng.
  Restore drill phải đối chiếu tombstone và operation count trước khi mở lại traffic.
- PITR/WAL và failover do managed DB vận hành; pg_dump đơn lẻ không đạt RPO 5 phút.
- Lập lịch `scripts/retention.mjs` theo `retention.cron`; quan sát log/cảnh báo lỗi.

## Pilot và go/no-go

`rollout.json` chứa ngưỡng 10 → 25 → 50 → 100%, pilot 50–100 người, điều kiện dừng.
Chỉ mở traffic khi load report, restore drill, security/accessibility review, quyền nội dung,
ngân sách và on-call có bằng chứng. Không đổi `productionApproved` chỉ vì test dev pass.
Ghi incident với request ID; log không ghi password/token, reset URL query hay bài viết/ảnh.
