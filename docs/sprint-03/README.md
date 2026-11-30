# Sprint 3 · Tài khoản, hồ sơ và phiên đăng nhập

## Kết quả

Backend ChiEng dùng Supabase Auth cho xác nhận email, đăng nhập và khôi phục mật khẩu. PostgreSQL lưu hồ sơ, phiên ChiEng và giới hạn yêu cầu. Ứng dụng web có luồng tạo tài khoản, nhập mã xác nhận, đăng nhập, tải/lưu hồ sơ, quên mật khẩu, đặt lại mật khẩu và đăng xuất. Gói tĩnh vẫn mở được ở chế độ khách. Runtime tài khoản chỉ phục vụ bài thử đã dựng trong `dist/preview`. Quyền truy cập giáo trình đầy đủ cần được triển khai và kiểm tra trước khi đưa các tài nguyên đó lên server.

| API | Hành vi |
|---|---|
| `GET /api/auth/status` | Trả trạng thái khách hoặc hồ sơ phiên hiện tại. |
| `POST /api/auth/register`, `POST /api/auth/confirm` | Gửi mã xác nhận qua email và mở phiên sau khi mã hợp lệ. |
| `POST /api/auth/sign-in`, `POST /api/auth/sign-out` | Tạo và thu hồi phiên ChiEng. |
| `POST /api/auth/forgot`, `POST /api/auth/reset` | Yêu cầu mã khôi phục, đổi mật khẩu và thu hồi các phiên cũ. |
| `GET /api/profile`, `PATCH /api/profile` | Đọc và cập nhật tên hiển thị, múi giờ và số phút mục tiêu. Server lấy tài khoản từ phiên. |

Cookie chỉ mang mã ngẫu nhiên của phiên và hết hạn sau tối đa bảy ngày. Cookie có HttpOnly và SameSite=Lax. Với HTTPS, cookie dùng tiền tố `__Host-` và Secure. Backend lưu hash của mã cookie và mã hóa refresh token provider. PostgreSQL khóa bản ghi trong lần làm mới phiên để các yêu cầu đồng thời dùng cùng kết quả. Các yêu cầu ghi kiểm tra Origin, còn các điểm xác thực công khai giới hạn theo địa chỉ kết nối và email đã chuẩn hóa. Luồng khôi phục thu hồi phiên ChiEng trước khi đổi mật khẩu, chặn đăng nhập song song và tiến hành thu hồi phiên tại Supabase. Giá trị mã, mật khẩu và refresh token nằm ngoài log ứng dụng. [Backend](../../server/accounts.cjs) · [Lưu phiên và hồ sơ](../../server/identity-store.cjs)

## Chạy tích hợp và staging

```sh
npm ci
npx playwright install chromium
docker compose -p chieng-sprint-3 -f tests/fixtures/auth/compose.yml up -d
npm run test:identity
npm run test:smoke
docker compose -p chieng-sprint-3 -f tests/fixtures/auth/compose.yml down -v
```

Tích hợp dùng PostgreSQL, Supabase Auth (GoTrue) và Mailpit riêng cho kiểm thử. Tất cả tài khoản và email đều là fixture. Test lấy mã từ email SMTP thực, xác nhận không đăng nhập được trước khi xác minh, kiểm tra cách ly hồ sơ, chống sửa từ origin khác, refresh đồng thời, hết hạn và thu hồi phiên khi đăng xuất hoặc đổi mật khẩu. Chromium đi qua giao diện đăng nhập, cập nhật hồ sơ, tải lại và đăng xuất. CI khởi động và dọn các dịch vụ này theo từng lần chạy. [Kiểm thử tích hợp](../../tests/integration/identity.test.cjs) · [Workflow](../../.github/workflows/demo-smoke.yml)

Commit `1797866` đã qua GitHub Actions. Job chạy lint, ba unit test routing, ba smoke test trình duyệt và bảy ca tích hợp identity. Job đã dọn các container thử nghiệm và tạo artifact staging với bài/audio tự tạo. [Kết quả CI](https://github.com/nkn484/ChiEng-demoRepo/actions/runs/46355646740)

Để chạy với Supabase Auth được quản lý, bật xác nhận email và dùng mailer có SMTP hoạt động. Đặt mẫu **Confirm signup** và **Reset password** để gửi mã `{{ .Token }}`, trùng với cách website yêu cầu nhập mã. Cấu hình site URL đúng origin. Backend dùng các biến sau:

- `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY` của dự án.
- `DATABASE_URL` kết nối PostgreSQL của ứng dụng. Backend yêu cầu `sslmode=verify-full` cho kết nối PostgreSQL ngoài loopback. Backend áp dụng migration khi khởi động.
- `SESSION_TOKEN_KEY` là 32 byte ngẫu nhiên mã hóa Base64. Dùng cùng giá trị bí mật giữa các instance. Quay vòng khóa cần thu hồi các phiên đang lưu bằng khóa cũ.
- `APP_ORIGIN` là HTTPS origin của website, hoặc HTTP loopback cho phát triển. `PORT` mặc định là 3000, `BIND_ADDRESS` mặc định là 127.0.0.1. Với reverse proxy, nếu cấu hình `TRUST_PROXY_IP`, proxy phải ghi đè header `X-Real-IP` bằng địa chỉ nguồn đã xác minh. Khi bỏ cấu hình này, backend giới hạn theo địa chỉ kết nối trực tiếp.

Chạy `npm run build` rồi `npm start`. Môi trường Supabase/SMTP được quản lý và TLS ở địa chỉ triển khai chưa được xác nhận trong lần kiểm thử này. Kết quả hiện có dùng các dịch vụ tích hợp cục bộ.

## Rà soát bảo mật Sprint 2–3

| Phạm vi | Thay đổi và bằng chứng |
|---|---|
| Mã xác thực và khôi phục | Tách OTP xác nhận đăng ký khỏi OTP khôi phục. Kiểm thử trên GoTrue xác nhận mã khôi phục bị từ chối ở bước xác nhận đăng ký và vẫn dùng được đúng mục đích. Thêm kiểm thử mất bước ghi cuối sau khi mật khẩu đổi. Phiên cũ vẫn bị thu hồi và đăng nhập tạm khóa tối đa 5 phút nếu bước hoàn tất thất bại. |
| Preview và phản hồi HTTP | Build dựng mới thư mục preview để loại tệp cũ, dùng fixture tự tạo và bỏ liên kết phông chữ bên ngoài khỏi preview. CSP giới hạn script và kết nối ứng dụng theo origin. Runtime tài khoản cấm nhúng trang, gửi HSTS khi cấu hình HTTPS và thêm `no-store` cho phản hồi danh tính. |
| Mic, nhận dạng và AI | Nhận dạng mặc định tắt, bỏ qua lựa chọn cũ chưa ghi nhận đồng ý. Người học bật sau thông báo hoặc đồng ý khi dùng nút nhập bằng giọng nói. Chromium với thiết bị giả xác nhận track mic dừng khi điều hướng. Website chờ gateway AI backend theo D05. |
| CI và thư viện | Pin GitHub Actions theo commit, ảnh container theo digest, tắt lưu credential checkout và chạy `npm audit`. Kết quả audit tại thời điểm rà soát báo 0 cảnh báo từ lockfile. Đã đối chiếu Hanzi Writer 3.7.3 trong repo với tệp của gói npm chính thức. |

Các kiểm tra trên áp dụng cho mã, CI và môi trường tích hợp. Cần xác nhận chính sách Supabase, cấu hình SMTP, TLS và giới hạn yêu cầu ở reverse proxy của môi trường thật trước pilot. Phiên local kiểm tra thay đổi từ provider ở mốc refresh, nên thu hồi từ ngoài ChiEng có thể có độ trễ. Tiến độ vẫn cục bộ theo trình duyệt và sẽ chuyển sang phạm vi tài khoản ở Sprint 4.

### Kiểm thử hồi quy bảo mật ngày 30/11/2026

| Trường hợp | Kết quả mong đợi đã kiểm tra |
|---|---|
| Hai tab dùng chung cookie | Khi tab thứ hai đổi tài khoản, lưu biểu mẫu cũ nhận HTTP 409 và hồ sơ tài khoản mới giữ nguyên. Mở lại hộp thoại trong lúc API báo lỗi sẽ ẩn dữ liệu hồ sơ. |
| Phiên bị thu hồi trong khi lưu | PostgreSQL kiểm tra phiên ở câu lệnh cập nhật. Khi phiên đã bị thu hồi trước câu lệnh đó, API trả 401 và giá trị cũ được giữ lại. |
| OTP và phiên | GoTrue chỉ chấp nhận mã đúng mục đích. Dùng lại mã đăng ký hoặc khôi phục đã tiêu thụ bị từ chối. Khi nhà cung cấp tạm ngắt trong lúc làm mới phiên, API trả 503 và cho thử lại. Nếu danh tính trả về thay đổi, phiên bị thu hồi. |
| API và preview | Kiểm tra cả bảy đường dẫn ghi với Origin thiếu, Origin có giá trị `null`, Origin khác và phương thức sai. Kiểm tra kiểu nội dung, kích thước và giá trị hồ sơ. Các tệp cấu hình, fixture nội bộ và dữ liệu ngoài preview trong bộ kiểm thử đều trả 404 với GET và HEAD. |
| Giới hạn yêu cầu | Với tám thao tác đồng thời trên cùng một khóa có hạn mức năm, đúng năm thao tác được chấp nhận. Cửa sổ tiếp theo mở đúng thời điểm hết hạn. |
| Mic và nhận dạng | Chromium dùng nguồn âm thanh tổng hợp và bộ nhận dạng mô phỏng. Kiểm tra từ chối quyền, cấp quyền sau khi đã rời bài, rời trang lúc bộ xử lý âm thanh đang chờ, rời hội thoại giữa hai lượt và kết quả đọc chính tả đến muộn. |

Bộ kiểm thử gồm 4 unit test, 9 ca smoke trên Chromium và 18 ca tích hợp danh tính. Các ca tích hợp dùng PostgreSQL, GoTrue, Mailpit và tài khoản riêng cho lần chạy. Trình duyệt gửi `expectedEmail` để phát hiện biểu mẫu cũ. Trường này là tùy chọn cho client API hiện hành. Server luôn lấy tài khoản đích từ cookie phiên. [Kiểm thử danh tính](../../tests/integration/identity.test.cjs) · [Kiểm thử trình duyệt](../../tests/lesson.smoke.spec.cjs)

## Bàn giao Sprint 4 · Nhập tiến độ khách

Trong Sprint 3, trạng thái học của demo vẫn nằm cục bộ theo origin. Hồ sơ tài khoản là dữ liệu riêng của server. Luồng nhập sau đây là thiết kế cho Sprint 4:

1. Gán mã ngẫu nhiên cho nguồn tiến độ guest và giữ trạng thái trong trình duyệt. Khi đăng nhập, hiển thị tài khoản đích và số mục có thể nhập. Chỉ bắt đầu khi người học chọn nhập.
2. Lập snapshot có phiên bản từ tiến độ cũ. Ánh xạ khóa quyển/bài và chỉ số block sang ID ổn định. Báo riêng mục chưa ánh xạ. Nếu đổi origin, dùng xuất/nhập do người học chủ động vì trình duyệt ngăn đọc dữ liệu của origin khác.
3. Gửi thao tác qua hàng đợi IndexedDB với `operation_id` ổn định cho lần nhập. Server gắn dữ liệu vào tài khoản từ phiên, không lấy định danh tài khoản từ payload.
4. Hợp nhất các mục đã hoàn thành và lấy điểm hợp lệ cao nhất. Chỉ đánh dấu bản snapshot đã nhập khi server xác nhận. Giữ nguyên nguồn cục bộ khi mất mạng hoặc gửi lại, và trả số mục được chấp nhận, trùng hoặc không ánh xạ.

Tiêu chí dùng cho Sprint 4 gồm nhập lại không ghi trùng, hai thiết bị giữ điểm cao nhất, và chuyển tài khoản không gửi dữ liệu sang tài khoản khác. [Kế hoạch Sprint 4](../architecture/05-weekly-sprint-plan.md#sprint-4--progress-service-và-offline-queue)
