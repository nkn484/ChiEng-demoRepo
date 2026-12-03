# Supabase cho ChiEng

Bộ cấu hình dành cho một dự án **staging riêng**, dùng Supabase Auth và PostgreSQL trong cùng dự án. Có thể chuẩn bị repo trước khi chọn tên miền. Bộ cấu hình đặt đăng ký công khai ở trạng thái đóng. Quyền học theo danh sách mời và ngày hết hạn D02 vẫn là công việc ở tầng ứng dụng.

## 1. Cấu hình Auth

Khi có dự án, đặt `SUPABASE_PROJECT_REF` và `SUPABASE_ACCESS_TOKEN` trong môi trường quản trị riêng. Cấp quyền đọc cấu hình Auth để so sánh, quyền ghi khi áp dụng. Token quản trị chỉ dùng cho bước này. Kiểm tra project ref trong Dashboard trước khi chạy lệnh ghi.

```sh
npm run supabase:config
npm run supabase:config -- --apply
```

Lệnh đầu in **tên** trường khác biệt. Lệnh thứ hai gửi các trường khác biệt đến Management API, rồi đọc lại để xác nhận. Chạy lại khi cấu hình đã khớp chỉ phát sinh một lần đọc. Tập trường gồm xác thực email, đóng đăng ký, tắt điện thoại và tài khoản ẩn danh, mật khẩu tối thiểu 12 ký tự, OTP 8 chữ số có hạn 600 giây, xoay refresh token với khoảng dùng lại 10 giây, tiêu đề và nội dung thư. Xem lại các giá trị trước khi áp dụng vào dự án có người dùng. [Các trường cấu hình](auth-settings.json) · [Mẫu email](templates/code.html) · [Supabase Management API](https://supabase.com/docs/reference/api/v1-update-auth-service-config)

Trong Dashboard, bật MFA cho thành viên quản trị, giữ quyền theo vai trò và tách dự án staging khỏi production. Trong **Authentication**, chỉ bật phương thức email cần dùng. Đặt **Site URL** là HTTPS origin của ChiEng và giới hạn redirect vào các URL cụ thể của cùng môi trường. Trong **SMTP**, khai báo nhà gửi, credential, cổng TLS và địa chỉ gửi đã xác minh. Kiểm tra SPF/DKIM trên miền gửi, đặt giới hạn gửi theo năng lực nhà cung cấp và khoảng gửi lại tối thiểu 60 giây. Lệnh quản trị bên trên giữ cấu hình SMTP và URL cho bước này. Dùng **Confirm signup** và **Reset password** với mẫu OTP của repo. [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [URL chuyển hướng](https://supabase.com/docs/guides/auth/redirect-urls)

## 2. Phân quyền và migration PostgreSQL

Với dự án chỉ phục vụ backend ChiEng, tắt Data API trong cấu hình dự án. Auth vẫn dùng endpoint riêng. Bật SSL enforcement và giới hạn mạng DB theo địa chỉ egress của backend và runner migration nếu hạ tầng có IP ổn định. [Bảo vệ Data API](https://supabase.com/docs/guides/database/secure-data) · [Kết nối PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)

Dùng kết nối **direct** hoặc **session pooler** của Dashboard cho migration. Chuẩn bị một libpq service tên `chieng_migration` với TLS `verify-full`, CA tin cậy và tài khoản sở hữu ba bảng ChiEng. Quản lý thông tin kết nối bằng secret của runner. Từ gốc repo, mở `PGSERVICE=chieng_migration psql -X`. Trên dự án mới, tạo vai trò một lần và đặt mật khẩu bằng lời nhắc của psql.

```sql
CREATE ROLE chieng_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\password chieng_runtime
```

Ghi mật khẩu vừa cấp vào secret backend. Nếu vai trò đã tồn tại, kiểm tra thuộc tính và quyền trước khi dùng lại. Chạy các migration trong một giao dịch dưới tài khoản migration. Khóa dùng chung với quy trình khởi tạo cục bộ.

```sh
PGSERVICE=chieng_migration psql -X -v ON_ERROR_STOP=1 --single-transaction \
  -c 'SELECT pg_advisory_xact_lock(932608157)' -c 'SET LOCAL search_path = public' \
  -f server/migrations/001-identity.sql -f server/migrations/002-identity-access.sql -f server/migrations/003-progress.sql
```

Migration giữ dữ liệu cũ, bật RLS trên ba bảng `public.identity_*` và hai bảng tiến độ của ChiEng và thu hồi quyền bảng từ `PUBLIC`, `anon`, `authenticated`, `service_role`. RLS cho vai trò backend làm việc trên các hàng của ứng dụng. Backend xác định người dùng từ phiên và kiểm tra quyền sở hữu ở truy vấn. Vai trò runtime được đọc/thêm/sửa hồ sơ, quản lý phiên và bộ đếm, không có quyền xóa hồ sơ hoặc thay đổi schema. Với tiến độ, runtime chỉ đọc/thêm biên nhận và đọc/thêm/sửa kết quả tổng hợp. Tài khoản migration giữ quyền DDL riêng. Nếu dự án cũ có quyền kế thừa hoặc quyền cấp theo từng cột, kiểm tra sẽ báo lỗi để quản trị viên xử lý đúng quyền trên dự án đó. [Migration phân quyền](../server/migrations/002-identity-access.sql)

## 3. Kết nối backend và xác minh

| Biến trên backend | Giá trị lấy ở đâu |
|---|---|
| `APP_ORIGIN` | Origin HTTPS chính xác của staging, không kèm đường dẫn hay dấu gạch cuối. |
| `SUPABASE_URL` | Project URL trong Dashboard. |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key của đúng dự án. Backend cũng nhận legacy anon key. |
| `DATABASE_URL` | Chuỗi direct hoặc session pooler, đăng nhập bằng `chieng_runtime`. Với pooler, giữ hậu tố project ref trong username theo Dashboard. Thay mật khẩu đã URL-encode và đặt `sslmode=verify-full`. Khi cần CA riêng, gắn tệp CA vào backend rồi thêm `sslrootcert` vào chuỗi kết nối. |
| `SESSION_TOKEN_KEY` | 32 byte ngẫu nhiên Base64, chung cho các instance trong một môi trường, khác giữa staging và production. Tạo bằng trình quản lý secret hoặc `openssl rand -base64 32` trong phiên quản trị riêng. |

```sh
npm run supabase:check
npm run build
npm start
```

`supabase:check` dùng các biến trên để đọc metadata PostgreSQL và endpoint Auth `/settings`. Lệnh kiểm tra quyền hiệu lực của runtime, quyền của các vai trò Data API, RLS, bật xác nhận email và các phương thức đăng nhập được công bố. Kết quả cho biết đăng ký đang mở hay đóng. Lệnh thoát khác 0 khi kiểm tra thất bại. Backend HTTPS tự kiểm tra quyền DB khi khởi động. Migration tự động chỉ áp dụng khi cả website và DB là cấu hình phát triển loopback. API dùng pool mặc định tối đa 10 kết nối mỗi tiến trình. Tính tổng số tiến trình và chừa dung lượng cho Auth, migration cùng thao tác khôi phục khi chọn kích cỡ database.

## 4. Bằng chứng bảo mật và vận hành

| Hạng mục | Đã xác minh cục bộ ngày 02/12/2026 | Còn phải xác minh trên dự án thật |
|---|---|---|
| Auth và OTP | GoTrue gửi mail qua Mailpit với mẫu chung, xác nhận mã 8 chữ số đúng mục đích. Một lần chạy GoTrue đóng đăng ký trả 422 và không tạo tài khoản. | So sánh cấu hình qua Management API, chạy `supabase:check`, thử OTP đến hộp thư thật và khôi phục bằng tài khoản thử. Nếu cần thử đăng ký mới, dùng staging cô lập với cửa sổ mở có kiểm soát rồi xác minh lại trạng thái đóng. |
| DB và phiên | Kiểm thử tích hợp chạy bằng `chieng_runtime`. Migration chạy lại giữ hồ sơ. Kiểm tra phát hiện tài khoản quản trị và quyền đọc phiên cấp nhầm cho `authenticated`. | Kiểm tra TLS/CA, Data API, quyền thực tế, mạng vào DB và giới hạn tại reverse proxy. Xác minh cookie Secure và HTTPS qua tên miền staging. |
| Backup và khôi phục | Đã dùng `pg_dump` và `pg_restore` vào DB riêng cùng cluster thử. Số bản ghi khớp cho 8 tài khoản Auth, 10 hồ sơ, 8 phiên và 37 bộ đếm. Quyền runtime sau khôi phục đạt kiểm tra. | Bật backup hằng ngày và PITR phù hợp với gói dịch vụ. Phục hồi sang đích cô lập, áp lại yêu cầu xóa và thu hồi các phiên có thể sống lại trước khi nhận traffic. Đo RPO ≤ 5 phút, RTO ≤ 60 phút, diễn tập mỗi quý. Quản lý riêng secret, cấu hình Auth/SMTP và mốc có thể khôi phục. |
| Theo dõi và ứng phó | Đã kiểm tra lỗi provider, HTTP 503, thử lại, giới hạn đồng thời và dọn phiên hết hạn ở tầng ứng dụng. | Theo dõi Auth 429/5xx, lỗi gửi thư, độ trễ API, kết nối DB, dung lượng và mốc PITR gần nhất. Gắn cảnh báo với người trực. Chạy synthetic mỗi 5 phút, đo availability ≥ 99,9%, thử tải và đo rollback app ≤ 15 phút. |

Khi thay khóa phiên, dừng cấp phiên trong thời gian chuyển đổi, thu hồi các phiên cũ và đặt cùng khóa mới trên tất cả instance trước khi mở lại. Khi rollback, giữ ACL/RLS và dùng bản backend tương thích với vai trò runtime. Phục hồi thử trên DB riêng nếu cần quay lại dữ liệu. D02 về quyền học theo đợt mời và D06 về tải/xóa dữ liệu vẫn phải được nghiệm thu trước pilot. [Backup Supabase](https://supabase.com/docs/guides/platform/backups) · [NFR và SLO ChiEng](../docs/sprint-01/04-nfr-slo.md)
