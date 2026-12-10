# Sprint 1 — Baseline sản phẩm và kỹ thuật

Ngày lập: 09/12/2026. Baseline: `27591fc58f5842235222de7d49adb8314b85a892`.
Trạng thái: đầu ra kỹ thuật đã chuẩn bị và kiểm thử cục bộ; chưa nghiệm thu sản phẩm.

## Hồ sơ bàn giao

- [Phạm vi, persona, journey và quyết định PO](product-scope.md).
- [Data inventory và privacy](data-privacy.md).
- [ADR và migration](architecture-decisions.md).
- [NFR, môi trường và rủi ro](readiness.md).
- [Inventory đo từ checkout](content-inventory.json).
- [Quy chuẩn đóng góp](../../../CONTRIBUTING.md).
- CI skeleton: `.github/workflows/ci.yml`.

## Bằng chứng

- `node scripts/inventory.mjs`: đọc được 4 quyển, 40 bài + 1 phần mở đầu, 816 block.
- Asset: 217 audio, 206 ảnh, 28 gói dữ liệu JS, 1 thư viện Hanzi Writer.
- `CHROMIUM_PATH=/usr/bin/chromium python3 -m unittest discover -s tests -v`:
  5 test passed; bài đại diện ở cả 4 quyển, catalog/HSK, flashcard,
  lưu tùy chọn qua reload, giải mã audio và trang hướng dẫn.
- Browser context riêng cho mỗi test; không đụng tiến độ trong trình duyệt người dùng.
- Google Fonts bị chặn trong test để xác nhận luồng học dùng được font fallback.
- CI workflow đã viết, chưa chạy trên GitHub; chưa có staging, benchmark 1.000 CCU,
  kiểm thử micro, review nội dung bởi giáo viên hoặc audit accessibility toàn diện.

## Cổng nghiệm thu trước Sprint 2

| Tiêu chí từ kế hoạch | Trạng thái | Người quyết định |
|---|---|---|
| Persona, journey, release scope | Đã soạn; chờ duyệt | PO/người dùng |
| NFR/SLO và 1.000 CCU | Đề xuất giữ nguyên tài liệu 04; chờ duyệt | PO + Tech Lead |
| Data/privacy decisions | Đã thống kê; chính sách chờ duyệt | PO/privacy owner |
| ADR và migration | Đã đề xuất | Tech Lead/người dùng phụ trách kỹ thuật |
| CI skeleton, coding standard, environments | Đã triển khai; CI remote chưa chạy | Engineering |
| Rủi ro có owner | Đã gán vai trò; chưa có tên người phụ trách | PO |

Không coi yêu cầu triển khai là chữ ký nghiệm thu hay bằng chứng đạt SLO.
Khi phạm vi được chốt, thực hiện Sprint 2 theo [kế hoạch gốc](../../architecture/05-weekly-sprint-plan.md),
không triển khai đồng thời các sprint sau.
