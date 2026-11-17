# 03. Cấu hình VPS và phương án triển khai

## 1. Phương án khuyến nghị: HA nhẹ + managed data

Phù hợp production 1.000 CCU.

| Thành phần | Cấu hình ban đầu |
|---|---|
| Load balancer | Managed hoặc 2 vCPU/2 GiB |
| API instance A | 4 vCPU, 8 GiB RAM, 40 GiB SSD |
| API instance B | 4 vCPU, 8 GiB RAM, 40 GiB SSD |
| Worker AI/background | 2-4 vCPU, 4-8 GiB RAM |
| PostgreSQL managed | 4 vCPU, 16 GiB RAM, 100 GiB SSD, PITR |
| Connection pooler | Managed hoặc cùng private network |
| Redis managed | 1-2 GiB RAM |
| Object storage | 50 GiB ban đầu |
| CDN | >= 5 TB/tháng kế hoạch, có thể scale 10+ TB |
| Network VPS | 200 Mbps trở lên; CDN gánh asset |

Ưu điểm:

- Không có single point of failure ở API.
- Deploy rolling, không downtime.
- DB có backup/PITR và vận hành tốt hơn.
- Scale API độc lập với database và CDN.

Đây là phương án mặc định cho launch chính thức.

## 2. Phương án tiết kiệm: một VPS production

Chỉ phù hợp private beta hoặc khi chấp nhận downtime.

| Thành phần | Cấu hình |
|---|---|
| VPS duy nhất | 8 vCPU, 16 GiB RAM, 200 GiB NVMe |
| Network | Cổng 1 Gbps |
| Transfer | >= 5 TB nếu có CDN; >= 10 TB nếu tự phục vụ audio |
| Services | Reverse proxy + API + PostgreSQL + Redis |
| Backup | Snapshot hằng ngày sang nhà cung cấp/vùng khác |

Điều kiện bắt buộc:

- Audio/ảnh vẫn nên dùng object storage + CDN.
- Giới hạn connection và dùng pooler.
- Backup ra ngoài VPS.
- Có máy dự phòng hoặc quy trình tạo lại VPS trong <= 60 phút.

Rủi ro:

- Một lỗi máy làm dừng toàn bộ hệ thống.
- Deploy và nâng cấp DB khó không downtime.
- Tranh chấp CPU/RAM giữa API, DB và worker.
- Không khuyến nghị cho production có doanh thu.

## 3. Phương án tăng trưởng: HA đầy đủ

Dùng khi vượt 1.000 CCU hoặc có SLA thương mại cao.

- Autoscaling API 2-6 instance, mỗi instance 4 vCPU/8 GiB.
- Worker pool tách riêng theo queue depth.
- PostgreSQL primary 8 vCPU/32 GiB, read replica nếu có bằng chứng cần.
- Redis HA 2-4 GiB.
- Multi-zone load balancer.
- Object storage/CDN đa vùng theo thị trường.
- WAF, bot protection và DDoS protection.

Không chuyển sang microservice chỉ vì tăng tải. Modular monolith stateless có thể phục vụ quy mô này và dễ vận hành hơn.

## 4. Môi trường

| Môi trường | Cấu hình đề xuất |
|---|---|
| Local | Docker/dev services hoặc cloud dev project |
| CI | Ephemeral DB/service |
| Staging | API 2 vCPU/4 GiB; DB 2 vCPU/4-8 GiB, 30 GiB |
| Production | Theo phương án HA nhẹ |

Staging phải giống production về topology, schema, CDN rule, migration và secret handling; dữ liệu có thể nhỏ hơn.

## 5. Quy tắc chọn VPS/nhà cung cấp

Đánh giá theo:

- Datacenter gần Việt Nam/Đông Nam Á, latency đo thực tế.
- SLA và lịch sử uptime.
- Private network giữa API/DB/Redis.
- Snapshot, PITR và restore rõ ràng.
- Egress/CDN pricing minh bạch ở mức 5-10 TB/tháng.
- Dễ tăng CPU/RAM/disk không downtime lớn.
- Có metrics, logs, firewall, secret management.
- Hỗ trợ Terraform/IaC hoặc API đầy đủ.
- Có quy trình xử lý sự cố và support phù hợp.

Không chọn chỉ dựa trên số vCPU; cần benchmark CPU, disk IOPS, network và database latency.

## 6. Ngưỡng scale

- API CPU p95 > 65% trong 15 phút: scale out.
- API memory > 75%: điều tra leak/cache, sau đó scale.
- DB CPU p95 > 60% hoặc query p95 tăng liên tục: tối ưu query/index trước khi nâng máy.
- DB connection > 70% pool: chỉnh pool/backpressure.
- Disk > 60% cảnh báo, > 75% mở rộng.
- Queue AI oldest job > 30 giây: scale worker hoặc giảm quota.
- CDN hit ratio < 90%: điều tra cache key/TTL; mục tiêu >= 95%.

