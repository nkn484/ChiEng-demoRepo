# ADR và lộ trình chuyển đổi

Bốn ADR ghi quyết định D09 và trình tự chuyển đổi. Chọn framework và nhà cung cấp sau khi thử tại Sprint tương ứng.

## ADR-01 · Frontend và ranh giới module

- **Bối cảnh:** demo có luồng học ổn định trên một trang, dùng browser storage và nạp dữ liệu theo bài. Đổi toàn bộ cùng lúc sẽ khó so sánh hành vi.
- **Phương án:** tách dần khỏi `index.html` hoặc thay toàn bộ app shell và bộ trình phát trong một lần.
- **Quyết định:** tách dần theo ranh giới app shell/routing, trình phát bài, audio, bài tập, luyện nói và HSK. Chọn một lát cắt từ catalog đến mở bài để thử build và đối chiếu demo. Giữ URL/deep link cũ bằng lớp ánh xạ, ghi chú URL có chỉ số bài và block. Giữ lối quay về demo trên môi trường nội bộ trong giai đoạn chuyển đổi.
- **Hệ quả:** có giai đoạn hai đường chạy. QA phải so sánh các luồng đại diện và ghi rõ hành vi nào được chủ đích thay đổi. Sprint 2 dùng lát cắt để chọn framework/toolchain dựa trên thời gian build, chi phí chuyển và khả năng kiểm thử.

## ADR-02 · API, identity và tác vụ nền

- **Bối cảnh:** cần phân quyền học, đồng bộ tiến độ, CMS và AI gateway. Demo chạy phần lớn trên browser, có tích hợp AI phụ thuộc môi trường chủ.
- **Phương án:** modular monolith stateless hoặc triển khai dịch vụ độc lập cho từng domain ngay.
- **Quyết định:** một API stateless chia domain identity, quyền học, progress, đánh giá, nội dung và quản trị. Dùng provider danh tính quản lý sẵn có luồng đăng nhập, thu hồi phiên và reset mật khẩu. API kiểm tra quyền bằng identity từ phiên và dữ liệu quyền của server. Website phụ trách xin quyền mic và khởi chạy nhận dạng bằng trình duyệt. Với tác vụ AI, website gọi API nội bộ. Backend xác thực, kiểm tra quyền, áp quota, timeout và kiểm tra đầu vào/đầu ra trước khi trả kết quả. Lời gọi và thông tin xác thực của provider AI nằm ở backend. PO điều chỉnh quota qua cấu hình có phân quyền và audit. Giữ phương án chấm cục bộ khi AI chưa bật hoặc không khả dụng.
- **Hệ quả:** API có thể nhân bản theo tải và cần hợp đồng request/response rõ. Chọn provider và phương án phiên ở Sprint 3 dựa trên yêu cầu về quyền, thị trường, chi phí, bảo mật và dữ liệu.

## ADR-03 · PostgreSQL và đồng bộ

- **Bối cảnh:** demo chỉ giữ điểm và tiến độ tổng hợp, dùng khóa bài và chỉ số block. Các thay đổi nội dung và ghi đồng thời cần định danh ổn định.
- **Phương án:** PostgreSQL với giao dịch và ràng buộc duy nhất hoặc kho trạng thái do từng client ghi đè.
- **Quyết định:** PostgreSQL là nguồn chuẩn. IndexedDB lưu hàng đợi offline. Client gửi `operation_id`, server chống ghi trùng trong giao dịch theo người dùng và thao tác. Completion tăng một chiều trong cùng phiên bản, best score lấy giá trị lớn nhất, lượt làm ghi nối tiếp và gắn content version. Trả lại trạng thái chuẩn để client cập nhật.
- **Hệ quả:** phải lập ánh xạ nội dung cũ, test gửi lại và xung đột giữa hai thiết bị. Khi bản sửa đổi đổi tiêu chí hoàn thành, phụ trách nội dung và PO chốt quy tắc bảo toàn tiến độ. Bổ sung Redis và worker khi đến phần rate limit hoặc tác vụ nền cần chúng.

## ADR-04 · Phân phối media và phiên bản nội dung

- **Bối cảnh:** bài, ảnh, dữ liệu nét chữ và 217 tệp MP3 đang đóng gói trong checkout. Kế hoạch tách tải media khỏi API.
- **Phương án:** để API phục vụ tài nguyên hoặc phát hành manifest và media qua object storage/CDN.
- **Quyết định:** importer chuyển `data/js` sang schema ổn định. Manifest trỏ đến nội dung có phiên bản và media có checksum hoặc tên gắn hash. Media có cache dài, manifest có TTL ngắn. CDN hỗ trợ HTTP Range. Quyền cấp phép xác định asset được đưa lên từng môi trường. Nội dung riêng tư dùng chính sách quyền hoặc URL có thời hạn theo thiết kế tại Sprint 5.
- **Hệ quả:** cần kiểm tra schema, tham chiếu và quyền trước khi publish. Có manifest hiện hành và manifest trước để quay lui. Kiểm tra chính sách cache và hủy cache khi gỡ tài nguyên. Chọn nhà cung cấp sau khi đo latency gần Việt Nam, cache hit và egress.

## Sơ đồ đích

```mermaid
flowchart LR
    W["Browser / PWA"] --> C["CDN và object storage"]
    W --> API["API stateless"]
    W --- Q["IndexedDB: thao tác chờ gửi"]
    W --> B["Quyền mic và nhận dạng giọng nói của trình duyệt"]
    API --> ID["Provider danh tính"]
    API --> DB["PostgreSQL"]
    API --> R["Redis"]
    API --> JOB["Hàng đợi và AI worker"]
    JOB --> AI["Provider AI"]
    CMS["CMS"] --> API
    CMS --> C
```

## Trình tự và cách quay lui

| Đợt | Chuyển phần nào | Bằng chứng để chuyển tiếp | Quay lui |
|---|---|---|---|
| Sprint 2 | Catalog, routing và mở bài mẫu | Smoke test demo và lát cắt mới có cùng kết quả trên các bước được chuyển | Chuyển đường dẫn về demo nội bộ |
| Sprint 3–4 | Identity, ghi tiến độ, nhập guest/demo | Kiểm tra phân cách tài khoản, nhập lại và xung đột, xác nhận với hai thiết bị | Tạm dừng importer hoặc ghi mới qua cờ triển khai, giữ dữ liệu DB và hàng đợi để đối chiếu trước khi tiếp tục |
| Sprint 5–6 | Importer, media và lesson player | Kiểm tra manifest, media, bốn bài đại diện và các deep link đã chọn | Quay về bản app hoặc manifest có tương thích phiên bản. Giữ phiên bản nội dung đã tham chiếu cho lượt làm trước đó |
| Sprint 7–14 | Bài tập, offline, luyện nói, SRS/HSK, CMS và AI | Kiểm thử theo từng module, có phương án xử lý lỗi và review về dữ liệu | Quay lui theo cờ hoặc theo bản phát hành, bảo toàn thao tác đã xác nhận và audit |

[Kiến trúc đích](../architecture/01-target-architecture.md) · [Kế hoạch Sprint](../architecture/05-weekly-sprint-plan.md)
