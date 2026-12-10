# Hán ngữ tự học — ChiEng

Ứng dụng học tiếng Trung cho người Việt, gồm 4 quyển sơ cấp và HSK.
Bản triển khai hiện tại có frontend ES modules/Vite, API Fastify, PostgreSQL,
đăng nhập, tiến độ offline, bài làm, SRS, CMS và các adapter vận hành.

## Chạy để review

Yêu cầu Node 24 trở lên:

```sh
npm ci
npm run content:import
npm start
```

API và giao diện dùng chung port **3001**. Dev dùng PostgreSQL nhúng PGlite tại
`.local/db`; không cần tạo tài khoản cloud hay secret để học thử/đăng ký.
Trình duyệt dùng origin `http://localhost:3001`; nếu đổi origin, đặt `APP_ORIGIN`
đúng giá trị để bảo vệ CSRF hoạt động. File `.env` không tự được nạp;
có thể dùng `node --env-file=.env server/index.mjs`.

- Học không tài khoản: tiến độ giữ ở trình duyệt.
- Tài khoản: đăng ký bằng email và mật khẩu từ 12 ký tự, rồi học và đồng bộ.
- Nhập tiến độ cũ: chọn **Tài khoản → Nhập tiến độ demo cũ**.
- Offline: chọn **Ngoại tuyến**, tải bài/gói trước khi ngắt mạng.
- CMS: tạo tài khoản, dừng API local, chạy `node scripts/admin.mjs EMAIL editor`,
  khởi động lại; reviewer/admin được xuất bản/rollback.
- `/legacy.html` là demo gốc, dùng làm fallback. Không có backend sync trên đường này.

SMTP reset mật khẩu, AI và S3 cần cấu hình riêng; AI mặc định tắt. Không có admin
hay mật khẩu mặc định. Đây là bản phát triển để review, chưa có chứng nhận production.

## Tài liệu

- [Kiến trúc hệ thống hiện tại — Word](docs/current/Kien-truc-he-thong-ChiEng-hien-tai.docx)
- [Bản nguồn tài liệu kiến trúc](docs/current/kien-truc-he-thong.md)

- [Hướng dẫn phát triển và kiểm thử](CONTRIBUTING.md)
- [Trạng thái từng sprint, giới hạn và bằng chứng](docs/delivery/README.md)
- [Kiến trúc code đang chạy](docs/delivery/implementation.md)
- [Triển khai, backup, load test và rollout](ops/README.md)
- [Kế hoạch 18 sprint gốc](docs/architecture/05-weekly-sprint-plan.md)
