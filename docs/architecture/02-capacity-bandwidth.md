# 02. Ước lượng tải, dung lượng và băng thông

## 1. Giả định tải chuẩn

| Thông số | Giá trị thiết kế |
|---|---:|
| Tài khoản năm đầu | 50.000 |
| DAU tham chiếu | 10.000 |
| Peak CCU | 1.000 |
| CCU bình quân tháng | 300 |
| Thời lượng session | 45 phút |
| Tỷ lệ đang nghe audio tại một thời điểm | 35% bình quân, 40% peak |
| Bitrate kế hoạch sau tối ưu | 128 Kbps bình quân, 160 Kbps high case |
| Ghi tiến độ peak | 5 lần/user/phút |
| API đọc peak | 2 lần/user/phút |

## 2. Tải API

Peak progress write:

```text
1.000 user x 5 write/phút / 60 = 83 write request/giây
```

Peak API read:

```text
1.000 user x 2 read/phút / 60 = 33 read request/giây
```

Khi cộng login, refresh, CMS, retry và headroom 2 lần, hệ thống nên được kiểm thử ở mức tối thiểu:

- 200 request/giây sustained.
- 400 request/giây spike trong 5 phút.
- 1.000 session hoạt động đồng thời.

Nên batch progress event 5-20 bản ghi/request khi sync offline để giảm overhead.

## 3. Băng thông audio

### 3.1 Peak throughput

Expected peak:

```text
1.000 CCU x 40% nghe x 128 Kbps = 51,2 Mbps
Headroom 2x = 102,4 Mbps
```

High case:

```text
1.000 CCU x 40% nghe x 160 Kbps = 64 Mbps
Headroom 2x = 128 Mbps
```

Kết luận:

- Nếu có CDN: VPS không cần gánh 100-128 Mbps audio; origin traffic phải thấp nhờ cache hit >= 95%.
- Nếu không có CDN: cần cổng 1 Gbps, transfer quota thực tế ít nhất 10 TB/tháng và chấp nhận rủi ro origin overload.

### 3.2 Egress tháng

Công thức:

```text
TB/tháng = average_CCU x audio_ratio x bitrate_Kbps x 2.592.000 giây / 8 / 10^9
```

| Kịch bản | CCU bình quân | Audio ratio | Bitrate | Egress/tháng |
|---|---:|---:|---:|---:|
| Thấp | 100 | 25% | 96 Kbps | ~0,78 TB |
| Kế hoạch | 300 | 35% | 128 Kbps | ~4,35 TB |
| Cao | 500 | 40% | 160 Kbps | ~10,37 TB |

Các số trên chưa tính ảnh/JS nhưng audio chiếm phần lớn. Cần đo CDN logs sau beta để thay giả định bằng dữ liệu thật.

## 4. Dung lượng object storage

Demo hiện tại chỉ khoảng 190,79 MiB. Dung lượng production lớn hơn do version, rendition và upload.

| Hạng mục | Baseline | Khuyến nghị cấp ban đầu |
|---|---:|---:|
| Nội dung hiện tại | 0,19 GiB | 1 GiB |
| 5 version + audio/ảnh tối ưu | 1-3 GiB | 10 GiB |
| Nội dung mới trong năm | 5-20 GiB | 30 GiB |
| Upload tạm/AI | phụ thuộc policy | 10 GiB |
| Tổng object storage | | 50 GiB ban đầu |

Nếu lưu audio người học, dung lượng tăng rất nhanh. Ví dụ 10.000 user x 1 phút/ngày x 1 MiB/phút = 10 GiB/ngày, khoảng 300 GiB/tháng. Khuyến nghị không lưu mặc định; nếu cần QA thì lấy mẫu có consent và retention 7 ngày.

## 5. Dung lượng database

Giả định 10.000 DAU, 30 progress/attempt record/ngày, trung bình 1 KiB dữ liệu thô:

```text
10.000 x 30 x 1 KiB = ~293 MiB/ngày dữ liệu thô
~8,6 GiB/tháng dữ liệu thô
```

Tính index, MVCC, audit và headroom 2-3 lần:

- Database 100 GiB cho năm đầu là baseline hợp lý.
- Bật cảnh báo ở 60%, mở rộng ở 75%.
- Attempts chi tiết retention 12-24 tháng theo nhu cầu sản phẩm.
- Analytics clickstream không lưu dài hạn trong DB giao dịch.

## 6. Log và backup

| Hạng mục | Khuyến nghị |
|---|---|
| Application logs | 30 ngày searchable, 90 ngày archive |
| Audit log admin | >= 12 tháng |
| DB backup | Daily + point-in-time recovery |
| Backup retention | 30 ngày, monthly snapshot 6-12 tháng |
| Restore drill | Mỗi quý |
| Log storage ban đầu | 50-100 GiB hoặc dịch vụ managed |

Không log raw audio, access token, password, toàn bộ prompt ảnh hoặc dữ liệu cá nhân nhạy cảm.

## 7. Công thức cập nhật capacity

Mỗi tháng PO/Tech Lead cập nhật:

- Peak/average CCU.
- Audio ratio và bitrate thực tế.
- CDN hit ratio.
- API calls/session.
- Progress writes/session.
- DB growth/day.
- AI calls/DAU, token/call và cost/DAU.
- Tỷ lệ upload ảnh/audio và retention.

