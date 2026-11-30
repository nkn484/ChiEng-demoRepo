# Sprint 2 · Nền tảng frontend

## Frontend và cách quay lui

`index.html` giữ markup của app shell và thứ tự tải các script. Design tokens, CSS và logic triển khai nằm trong `app/`. Các phần bài học, bài tập, audio, luyện nói–viết và HSK được tách theo trách nhiệm. Các script dùng chung trạng thái trình duyệt trong bước chuyển này để giữ tương thích với nội dung đóng gói.

Routing hỗ trợ link bài và block hiện có, tải lại, nút Quay lại/Tiến và Trang chủ. Chỉ số bài trong URL vẫn là chỉ số mảng bắt đầu từ 0. Tham số `?legacy=1` bật cách điều hướng cũ. Nếu cần quay lui toàn bộ frontend, dùng bản trước Sprint 2 ở commit `65f171a`.

## Build và nghiệm thu

```sh
npm ci
npm run lint
npm run test:unit
npm run build
npx playwright install chromium
npm run test:smoke
```

Build ghi gói staging vào `dist/preview/`. Gói chỉ chứa mã ứng dụng, thư viện trình duyệt, bài mẫu tự viết và MP3 tạo cho kiểm thử. Phục vụ thư mục này bằng HTTP để xem bản staging cục bộ. Workflow tải gói đã kiểm thử lên Actions dưới tên `frontend-staging-preview`. Nhánh Sprint 2 có trigger push để chạy workflow trong khi việc mở PR được hoãn.

- Ba unit test kiểm tra định dạng URL và dữ liệu không hợp lệ.
- Ba smoke test Chromium kiểm tra phát MP3, chấm đúng/sai, giữ điểm, tải lại, lịch sử trình duyệt, link tới block và chế độ điều hướng cũ trên bản build.
- Kiểm tra thêm trên checkout qua HTTP cục bộ với kết nối ngoài bị chặn. Chromium tải được cả bốn quyển, mở Quyển 1, Bài 1, phát audio có sẵn và mở từ vựng HSK. Chính sách Chromium của môi trường chặn thử mở trực tiếp qua `file://`.
- GitHub Actions đã chạy thành công cho commit `7683b50` và tạo artifact `frontend-staging-preview`. Artifact là gói staging tải xuống, có thể phục vụ qua HTTP. [Kết quả GitHub Actions](https://github.com/nkn484/ChiEng-demoRepo/actions/runs/46354077528)

## Số đo cơ sở

So sánh bản trước Sprint 2 và bản tách frontend trên Chromium headless qua HTTP loopback với cùng dữ liệu mẫu. Thời gian là trung vị của năm lượt ở mỗi bản, dùng browser context mới cho mỗi lượt. Tổng byte là HTML, CSS, JS và Hanzi Writer. Cột gzip tính trên từng tệp, bỏ dữ liệu bài và MP3.

| Chỉ số | Bản trước | Bản tách frontend |
|---|---:|---:|
| Tài nguyên ứng dụng | 366.775 B | 368.995 B |
| Tài nguyên sau gzip | 115.205 B | 123.172 B |
| Từ bắt đầu tải đến khi thấy bài trong danh sách | 216 ms | 241 ms |
| Từ thao tác bấm đến khi thấy tiêu đề bài | 64 ms | 54 ms |

Đây là số đo cục bộ trên fixture. Phần đo Core Web Vitals trên thiết bị và mạng mục tiêu thuộc mốc hiệu năng đã định. `npm run build` tạo lại bảng kích thước từng tệp trong `dist/preview/bundle-sizes.json`.

## Bàn giao

Sprint 3 có thể tích hợp identity và phiên vào app shell. Dùng [D01 và D09 của Sprint 1](../sprint-01/07-bien-ban-review.md) để giữ luồng học thử và quyền truy cập. [Kế hoạch Sprint 3](../architecture/05-weekly-sprint-plan.md#sprint-3--identity-và-profile) · [Workflow](../../.github/workflows/demo-smoke.yml)
