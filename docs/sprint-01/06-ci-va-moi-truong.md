# CI, quy ước phát triển và môi trường

## Bằng chứng từ demo

Đã chạy trên commit `27591fc` bằng Chromium headless qua HTTP loopback, với yêu cầu tới mạng bên ngoài bị chặn. Kết quả xác nhận:

| Kiểm tra | Kết quả |
|---|---|
| Catalog | Bốn quyển Sơ cấp đều khả dụng |
| Mở bài | Quyển 1, Bài 1 hiển thị tiêu đề 你好 |
| Audio | Tệp `audio/b1/01-1.mp3` phát và thời gian tăng |
| Bài nghe–chọn | Chọn đáp án theo fixture có sẵn trong dữ liệu, trình chấm hiển thị 10/10, 100% |
| Lưu cục bộ | Tải lại cùng browser context, mở lại bài, block vẫn hoàn thành và `hanyu.progress` vẫn lưu điểm 100 |
| Lỗi JavaScript | Không phát hiện lỗi chưa được bắt trong luồng kiểm thử |

Lần chạy kiểm tra trình chấm theo dữ liệu hiện tại. Đáp án trong giáo trình cần một quy trình duyệt nội dung riêng. Mic thật, AI, trình duyệt khác và tải đồng thời chưa được đo trong lần chạy này. Các phiên bản Chromium/Playwright cần được pin khi đưa vào CI.

## CI Sprint 1

Workflow GitHub Actions chạy trên pull request và dùng một job Chromium. Phiên bản Node và Playwright được cố định trong workflow và lockfile. Khi thất bại, job tải trace và ảnh kiểm thử lên làm bằng chứng. [Workflow](../../.github/workflows/demo-smoke.yml)

Smoke test dùng trang và logic ứng dụng thật. Playwright cung cấp bài mẫu tự viết và MP3 âm 440 Hz tạo bằng FFmpeg, đồng thời chặn tải giáo trình, audio gốc và tài nguyên bên ngoài. Bài kiểm tra xác nhận mở bài, phát MP3, chấm 1/2 rồi 2/2, tải lại và giữ điểm 100 cùng dấu hoàn thành. [Bài kiểm tra](../../tests/lesson.smoke.spec.cjs) · [Dữ liệu mẫu](../../tests/fixtures/lesson.json)

Chạy cục bộ:

```sh
npm ci
npx playwright install chromium
npm run test:smoke
```

Nếu môi trường đã có Chromium và không tải được trình duyệt do Playwright quản lý, chạy `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:smoke`. Smoke test mới đã qua với Chromium cài sẵn trong môi trường phát triển. Nghiệm thu CI cần thêm kết quả chạy trên pull request.

## Quy ước phát triển

- **Thay đổi theo luồng người học.** PR nêu luồng ảnh hưởng, kết quả kiểm thử, phiên bản nội dung liên quan và cách quay lui nếu có migration.
- **Giữ ranh giới module.** UI gọi API/module qua hợp đồng được mô tả. Giữ logic chấm và phát audio gần module tương ứng. Chốt formatter và lint khi chọn toolchain.
- **Kiểm thử theo mức thay đổi.** Sửa luồng học chạy smoke. Sửa chấm điểm thêm ca đáp án đúng/sai. Sửa nội dung kiểm tra schema, tham chiếu và quyền tài nguyên. Sửa đồng bộ kiểm tra retry và xung đột.
- **Tách dữ liệu và quyền.** Dữ liệu thử dùng mẫu tổng hợp hoặc fixture được cấp phép. Secret dùng kho secret của môi trường. Khi bật analytics hoặc xử lý dữ liệu người học, cập nhật danh mục và tiêu chí nghiệm thu trước review.

## Môi trường

| Môi trường | Sử dụng | Dữ liệu và kiểm tra |
|---|---|---|
| Local / cloud dev | Phát triển frontend qua HTTP cục bộ, khởi tạo dịch vụ theo từng Sprint | Demo nội bộ hoặc fixture có quyền, kiểm tra luồng học và lỗi trình duyệt |
| CI | Pull request và build có thể lặp lại | Fixture được phép, DB ngắn hạn khi có backend, báo lỗi tự động |
| Staging | Nghiệm thu luồng, thử migration/rollback và kiểm thử tải có kiểm soát | Cấu trúc tương tự production khi có dịch vụ. Dữ liệu tổng hợp và khóa riêng |
| Production | Sau khi đạt go/no-go | Quyền riêng biệt, backup/PITR, giám sát, quản lý phát hành nội dung và quyền truy cập |

[Môi trường trong kiến trúc gốc](../architecture/03-vps-deployment-options.md#4-môi-trường) · [Trang demo](../../index.html)
