# Phát triển và kiểm tra

Dùng checkout hiện tại; mỗi task Cloud đã được cô lập, không tạo worktree nếu không
được yêu cầu. Node 24, Python 3.12 và Chromium được dùng trong kiểm thử.

```sh
npm ci
npm run content:import
npm run check
CHROMIUM_PATH=/usr/bin/chromium python3 -m unittest discover -s tests -v
npm start
```

Nếu chưa có Python Playwright: tạo `.venv`, cài `tests/requirements.txt`, chạy
`.venv/bin/python -m playwright install chromium`, rồi dùng Python trong venv.
`npm run check` chạy ESLint, test Node và Vite build. Browser tests tự khởi động
server/DB riêng; không dùng tài khoản người dùng hoặc dữ liệu production.

Build review: `npm run build`, rồi `SERVE_DIST=1 npm start`. Các module tương thích
với demo cũ được kiểm tra qua build và browser tests; ESLint hiện áp dụng cho code
platform mới, không bật toàn bộ luật lên các domain chuyển nguyên từ demo.
CI còn chạy cùng API tests trên PostgreSQL 17 service; local mặc định PGlite.

`content/catalog.json`, `content/versions/`, `.local/`, `dist/` là đầu ra không commit.
Khi phát hành nội dung mới, giữ archive version cũ để tái chấm attempts; không dùng
`git clean -fdx` trên máy đang giữ DB local. Các package pin qua `package-lock.json`.

## Coding standard

- Thay đổi theo từng sprint, có acceptance và bằng chứng; không ghi Done cho bước chưa chạy.
- JS mới dùng ES modules, `const`/`let`, không thêm global state; hàm xử lý dữ liệu thuần
  tách khỏi DOM để unit test. Python dùng 4 space, JS mới 2 space.
- Dùng `textContent` cho dữ liệu không tin cậy; nếu render HTML phải escape/sanitize.
- Không nuốt lỗi ở luồng mới; có lỗi người dùng hiểu được và log không chứa dữ liệu nhạy cảm.
- Stable ID/content version cho dữ liệu mới; không đổi ID/index demo trước migration plan.
- Không format lại monolith hàng loạt cùng thay đổi chức năng.
- Test hành vi và failure paths phù hợp; kiểm tra Git diff trước bàn giao.
- API mới validate input, authorize mọi resource, transaction và operation ID cho write.
- Không commit secrets, audio người dùng, báo cáo chứa PII hoặc dữ liệu production.
- PR ghi vấn đề, thay đổi, test đã chạy, giới hạn và rollback; cập nhật delivery tracker.

Build/lint và test phải pass trước bàn giao. Không gọi smoke test local là benchmark 1.000 CCU.
