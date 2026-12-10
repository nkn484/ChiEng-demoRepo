# Kết quả kiểm tra bản hiện tại

Các kiểm tra dưới đây chạy trong Cloud workspace trên code hiện tại; chưa push GitHub,
chưa deploy staging/production. Không xem đây là nghiệm thu đủ 18 sprint.

| Kiểm tra | Kết quả |
|---|---|
| ESLint code platform mới | Pass |
| Node API/domain suite | 13 passed, 0 failed |
| Python Playwright suites | 10 passed, 0 failed |
| Vite build | Pass, 21 modules transformed |
| Smoke bản build tại viewport 390px | Catalog, hash route, bài học, dialog tài khoản, API health, MP3 Range/206 pass |
| Axe WCAG2A/AA trang chủ + bài 1 | Không còn violation serious/critical trên hai màn hình đã kiểm tra |
| Git whitespace check + shell syntax backup/restore | Pass |

Regression đã xử lý: đổi hash không điều hướng, JSON header trên POST không body,
ARIA không hợp lệ/contrast, rate limit áp dụng nhầm static asset, mất identity khi
reload offline, caller sync không chờ batch đang chạy.

Import nội dung: 4 quyển, 1.666 câu hỏi, 452 asset. Gói HSK/character/pitch/TTS
được giữ trong datasets; số câu hỏi trên là câu hỏi lesson đã chuẩn hóa.

Build hiện tại: HTML 2,30 kB; CSS 55,72 kB; shell JS khoảng 20,35 kB;
learning runtime khoảng 240,20 kB (82,41 kB gzip); pitch worker 1,59 kB.
Đây là kích thước artifact, không phải LCP/INP thực địa.
Hanzi Writer được copy như vendor script cùng origin; cảnh báo Vite không bundle
classic script này là dự kiến, browser smoke đã xác nhận trang hoạt động.

Chưa chạy: CI GitHub/PostgreSQL server, Docker deployment, SMTP/AI/S3 thật, scanner,
CDN, load/soak 1.000 CCU, restore/PITR/failover, thiết bị micro thật, pilot.
Xem các phần code còn thiếu trong [bảng sprint](README.md) và [kiến trúc](implementation.md).
