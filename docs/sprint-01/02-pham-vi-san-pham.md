# Persona, hành trình và phạm vi phát hành

## Người học và nhu cầu

| Persona giả định | Việc muốn làm | Dấu hiệu sản phẩm đáp ứng |
|---|---|---|
| Người Việt mới bắt đầu | Hiểu cách đọc pinyin, nghe mẫu, tập nói một câu và biết làm tiếp gì | Mở được bài thử, nghe được hội thoại, hiểu phản hồi bài luyện |
| Người tự học quay lại | Tiếp tục đúng bài đang học và giữ tiến độ khi đổi thiết bị | Tìm được bài gần nhất, lần học đã hoàn thành vẫn được ghi nhận |
| Người ôn HSK 1–3 | Biết hôm nay cần ôn gì, kiểm tra điểm yếu qua đề thi | Thấy mục đến hạn và phần nghe/đọc/viết cần luyện thêm |
| Biên tập nội dung | Sửa lỗi bài hoặc audio, duyệt và phát hành phiên bản mới | Có bản xem trước, lịch sử duyệt và khả năng quay lui ở mốc CMS |

Đây là giả thuyết dùng để lập phạm vi. Đề xuất kiểm chứng trong pilot bằng cách quan sát người học mới mở bài thử và người học quay lại tìm bài đang học. Ghi thao tác bị vướng và lý do bỏ dở.

## Hành trình ưu tiên

| Bước | Hành động | Dấu hiệu thành công | Trường hợp cần xử lý |
|---|---|---|---|
| Khám phá | Xem khóa Sơ cấp, đầu ra, đề cương và bài thử | Tìm được bài thử từ trang khóa | Khóa chưa mở hoặc nội dung chưa được phép phát hành |
| Học thử | Mở bài, đọc pinyin và bản dịch, phát audio, nộp bài ngắn | Có phản hồi chấm điểm và bước tiếp theo | Audio lỗi có thông báo và nút thử lại, transcript vẫn xem được |
| Đăng ký và tiếp tục | Tạo tài khoản, nhận quyền học theo phạm vi pilot và chọn nhập tiến độ guest | Thấy bài đã học trên tài khoản sau khi nhập thành công | Tiến độ guest hợp với dữ liệu tài khoản bằng quy tắc đã duyệt, có thông báo nếu chưa nhập được |
| Quay lại và ôn tập | Mở bài gần nhất, ôn từ đến hạn, xem lại phần thi | Tìm được hoạt động tiếp theo và xem điểm theo phần | Khi mất mạng, trạng thái ghi tiến độ phân biệt đang chờ đồng bộ và đã lưu |

## Phạm vi theo mốc

| Mốc | Phạm vi để duyệt |
|---|---|
| Technical alpha · Sprint 6 | Danh mục cơ bản, một hành trình bài mẫu, tài khoản, nhập và lưu tiến độ, phân phối nội dung đã xác nhận quyền. Lộ trình Sprint 5 vẫn kiểm thử importer trên đủ 4 quyển và HSK trong phạm vi được phép. |
| Internal beta · Sprint 11 | Luồng bài tập có lịch sử, luyện nói, offline, trò chơi, SRS, HSK và kiểm tra cuối bài theo thứ tự kế hoạch. |
| Vận hành nội dung · Sprint 13 | CMS, bộ quyền biên tập, quy trình duyệt, kiểm tra media và quay lui phiên bản. |
| Ứng viên phát hành · Sprint 17 | AI chạy qua backend theo quyền và quota do PO điều chỉnh, analytics, kiểm thử bảo mật, trợ năng, tải và phục hồi. |
| Pilot và phát hành · Sprint 18 | Pilot 50–100 người, theo dõi lỗi và hoàn thành bài, sau đó rollout theo điều kiện go/no-go. Pilot miễn phí theo danh sách mời và chỉ dùng nội dung đã xác nhận quyền. |

**Pilot:** miễn phí theo danh sách mời, cấp quyền có chung ngày hết hạn. Guest xem đề cương và học bài thử được phép công bố. Người học đăng nhập để học khóa đầy đủ và đồng bộ. Checkout và thu phí được đưa ra khỏi phạm vi phát hành hiện tại.

**Quy tắc bài học:** hoàn thành khi ghi nhận đủ hoạt động bắt buộc theo phiên bản bài. Điểm kiểm tra hiển thị riêng. Mốc 80% dùng để gợi ý học lại. Người được cấp quyền khóa có thể mở các bài trong khóa.

**Chỉ số pilot đề xuất:** tỷ lệ mở bài thử sau khi xem khóa, tỷ lệ nộp hoạt động đầu tiên sau khi mở bài thử, tỷ lệ hoàn thành bài mẫu và tỷ lệ người đã học quay lại trong 7 ngày. PO duyệt định nghĩa và mục tiêu sau khi có số cơ sở. Chỉ dùng mã phiên hoặc mã người học giả danh và định danh nội dung trong sự kiện.

[Các mốc trong kế hoạch](../architecture/05-weekly-sprint-plan.md#2-milestone) · [Hướng dẫn học trên demo](../../HUONG-DAN-SU-DUNG.html)

## Tham chiếu quốc tế

Ngày rà soát: 30/11/2026. Phương pháp: đọc tài liệu và mã công khai của nhà phát triển trên GitHub. Các trang thương mại trực tiếp của Coursera, Udemy, Duolingo, Busuu, Babbel và HelloChinese được thử mở nhưng proxy từ chối. Phần dưới dựa trên nguồn chính thức đã đọc. Giá hiện tại, luồng thanh toán thực tế và trải nghiệm sau đăng nhập nằm ngoài phạm vi xác minh.

| Sản phẩm hoặc nền tảng | Điều nguồn công khai xác nhận | Áp dụng đề xuất cho ChiEng |
|---|---|---|
| Moodle · ghi danh có thu phí | Plugin hỗ trợ phí theo khóa, đơn vị tiền tệ, thời hạn ghi danh và vai trò cấp sau thanh toán. Phí bằng 0 cho phép luồng vào học không cần trả tiền. | Tách khóa học, quyền truy cập và trạng thái thanh toán. Nếu kích hoạt bán, hiển thị rõ giá, thời hạn và nội dung được truy cập trước khi xác nhận. [Plugin ghi danh có thu phí](https://github.com/moodle/moodle/blob/main/public/enrol/fee/lang/en/enrol_fee.php) |
| Moodle · tiến độ khóa | Tiến độ tính trên các hoạt động hỗ trợ completion và theo từng người học. | Định nghĩa tập hoạt động bắt buộc và nguồn dữ liệu dùng để tính phần trăm. Hiển thị điểm kiểm tra riêng với tiến độ. [Mã tính tiến độ](https://github.com/moodle/moodle/blob/main/public/completion/classes/progress.php) |
| Open edX · luồng học và thương mại | Ứng dụng học cung cấp đề cương, trang tiến độ và màn hình nội dung. Thành phần thương mại lịch sử tách danh mục sản phẩm và đơn hàng, và được đánh dấu deprecated. | Cho xem đề cương trước khi vào học. Sau khi có quyền, đưa người học đến bài đang học. Dùng cách phân ranh giới sản phẩm và đơn hàng để tham khảo, còn thư viện thanh toán sẽ được chọn riêng nếu phạm vi được duyệt. [Ứng dụng học](https://github.com/openedx/frontend-app-learning) · [Thành phần thương mại lịch sử](https://github.com/openedx/ecommerce) |
| Anki / AnkiWeb · ôn tập | Tài liệu mô tả đánh giá sau mỗi thẻ và lịch hiện lại. AnkiWeb cung cấp đồng bộ nhiều thiết bị và lưu ý về đồng bộ lần đầu. | Lưu sự kiện ôn và trạng thái đến hạn riêng. Khi nhập tiến độ cũ, hiển thị nguồn và kết quả nhập rõ ràng. [Hướng dẫn ôn](https://github.com/ankitects/anki-manual/blob/main/src/studying.md) · [Hướng dẫn đồng bộ](https://github.com/ankitects/anki-manual/blob/main/src/syncing.md) |
| LibreLingo · luyện ngôn ngữ trên web | Tài liệu dự án liệt kê bài luyện tương tác, ôn ngắt quãng và đồng bộ tiến độ. | Đặt bài luyện ngắn sau phần giải thích. Cho xem phản hồi và bước tiếp theo ngay sau khi nộp. Giữ bài học có cấu trúc để tái sử dụng từ vựng trong ôn tập. [Tài liệu nền tảng](https://github.com/LibreLingo/LibreLingo) |
