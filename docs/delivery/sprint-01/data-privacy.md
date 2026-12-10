# Data inventory và quyết định quyền riêng tư

## Quan sát từ checkout

Inventory máy đọc nằm trong `content-inventory.json`, tạo lại bằng
`node scripts/inventory.mjs`. Có 40 bài, 1 phần mở đầu, 816 block ở 4 quyển;
HSK nằm riêng trong các gói `data/js/hsk*.js`, không tính vào 816 block.
Chưa kiểm tra mọi reference audio/image: đó là acceptance Sprint 5.

| Dữ liệu hiện tại | Vị trí/luồng | Rủi ro migration |
|---|---|---|
| Nội dung, audio, ảnh, nét chữ | Repo, browser tải tĩnh | Quyền phân phối và đúng đáp án cần giảng viên review |
| Tùy chọn | localStorage `hanyu.prefs` | Origin khác không đọc được dữ liệu cũ |
| Hoàn thành/điểm/test | `hanyu.progress`, key quyển-số bài | Block dùng index, cần map stable ID khi version hóa |
| Game và HSK/SRS | `hanyu.games`, `hanyu.hsk` | Lịch/điểm phải hợp nhất theo event, không last-write-wins chung |
| Bản nháp viết | localStorage `hanyu.` + draftKey | Có thể chứa nội dung cá nhân; không tự động upload |
| Micro | Browser permission, xử lý speech/pitch | Speech recognition có thể dùng dịch vụ browser; cần consent riêng |
| Bài viết/ảnh gửi AI | `window.claude.use('sample')` nếu host hỗ trợ | Provider bridge tùy host; cần thay bằng gateway ở Sprint 14 |
| Font | Google Fonts | Request bên thứ ba; hệ thống fallback hoạt động khi chặn font |

Demo gọi `record(80)` sau phản hồi chấm ảnh, không phải điểm trích xuất từ đánh giá.
Theo backlog Sprint 14 phải bỏ điểm cố định này, không coi là chấm AI chính xác.

## Chính sách đề xuất, chưa áp dụng

- Không thu thập audio/ảnh mặc định, không dùng bài làm để train nếu chưa opt-in.
- AI không bật khi thiếu consent/provider/quota; không ghi raw prompt/audio/token vào log.
- Progress/profile giữ đến khi xóa tài khoản; attempts chi tiết 12 tháng, sau đó tổng hợp.
- Log ứng dụng 30 ngày searchable/90 ngày archive; audit admin 12 tháng.
- Backup 30 ngày và snapshot tháng 6 tháng; khi xóa tài khoản phải có tombstone để
  không tái tạo dữ liệu đã xóa khi restore; công bố cửa sổ hết hạn backup.
- Export/delete là quyền người học; người dùng chủ động chọn import bản nháp.
- Nếu bật upload tạm sau này: xóa sau xử lý, giới hạn tối đa 24 giờ; retention khác
  cần consent và quyết định PO/privacy owner trước khi bật.

Các mốc retention là đề xuất cần người phụ trách duyệt, không phải bảo đảm pháp lý.
Sprint 16 phải có job thực thi, kiểm thử xóa/export và policy UX trước beta lớn.
