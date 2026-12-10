# NFR, môi trường và rủi ro

## NFR/SLO đề xuất giữ nguyên

Nguồn chuẩn: `docs/architecture/04-non-functional-requirements.md`.

| Nhóm | Mục tiêu | Bằng chứng phải có / sprint |
|---|---|---|
| UX | LCP p75 ≤2,5s; INP p75 ≤200ms; CLS p75 ≤0,1 | Browser baseline Sprint 2, thiết bị mục tiêu + field telemetry Sprint 17/18 |
| API | Read p95 ≤500ms; progress p95 ≤800ms; lỗi <1% | Integration + k6, Sprint 17 |
| Tải | 1.000 CCU/4h; 200 RPS; spike 400 RPS/5 phút | Load report và kiểm tra không mất/trùng dữ liệu, Sprint 17 |
| Media | CDN lỗi <0,1%, hit ≥95%, 128Mbps peak | Range/cache/capacity tests, Sprint 5/17 |
| Availability | ≥99,9% tháng; RPO ≤5 phút; RTO ≤60 phút | PITR/restore drill + monitoring; đo tháng sau rollout |
| Rollback | App ≤15 phút; content ≤10 phút | Rehearsal Sprint 13/17 |
| Integrity/privacy | Retry-safe, authorization, consent, export/delete | Sprint 3/4/16 |
| Accessibility | Keyboard/focus, 360px, Android 4GiB | Automated + manual audit Sprint 16 |

Chưa chỉ tiêu tải/availability nào được chứng minh bằng smoke test hiện tại.
Tài liệu runbook 06 dùng `<` ở vài ngưỡng latency trong khi NFR dùng `≤`;
khi cài threshold Sprint 17 chọn ngưỡng chặt hơn và ghi rõ trong báo cáo.

## Môi trường

- Dev: checkout hiện tại, Python static server; test tự mở port loopback ngẫu nhiên.
- CI: runner ephemeral, Python 3.12 + Playwright pin, Node 24, không secret production.
- Sprint 2: build artifact + preview staging sau khi có đích triển khai.
- Sprint 3+: CI thêm DB/service ephemeral; staging tách DB/bucket/credentials,
  dữ liệu giả, topology/rule tương đồng production.
- Production: HA nhẹ trong tài liệu 03, 2 API instance + managed PostgreSQL/PITR,
  Redis, CDN; mọi chi phí/provider phải được chủ dự án chốt.
- Secrets ở secret manager/environment settings; không commit `.env` hay key.
- Chưa có staging/production URL, tài khoản hạ tầng, CI remote run hoặc pilot.

## Risk register

Owner là vai trò chịu trách nhiệm đề xuất; PO cần gán người thật trước nghiệm thu.

| ID | Rủi ro / mức | Owner | Giảm thiểu / hạn |
|---|---|---|---|
| R1 | Mất local progress khi đổi origin/ID — cao | Backend lead | Export, map ID, import idempotent; Sprint 4 |
| R2 | Monolith hồi quy khi tách module — cao | Frontend lead | Golden paths + flag fallback; Sprint 2/6 |
| R3 | Quyền nội dung/audio chưa kiểm chứng — cao | PO + content lead | Review quyền sử dụng trước publish CDN/Sprint 5 |
| R4 | Điểm ảnh cố định 80 không phản ánh đánh giá — cao | AI/backend lead | Bỏ điểm giả, validate output; Sprint 14 |
| R5 | Micro/speech khác browser, consent chưa chuẩn — cao | Frontend + QA | Matrix thiết bị và consent; Sprint 9/16 |
| R6 | Chi phí egress/AI và quota chưa chốt — cao | PO + DevOps | Budget alerts, AI off, chọn provider; Sprint 5/14 |
| R7 | Năng lực 1.000 CCU mới là giả định — cao | DevOps + QA | Load/soak + restore có số đo; Sprint 17 |
| R8 | CI/staging chưa chạy ngoài máy dev — trung bình | DevOps | Chạy pipeline và ghi URL/run ID; Sprint 2 |

## Thứ tự thực thi tiếp theo

Sau cổng nghiệm thu Sprint 1: Sprint 2 shell/router/tokens, module contracts,
build/lint/unit tests, fallback demo, browser checks, performance baseline và staging.
Không coi dựng shell là hoàn thành migration lesson (Sprint 6), không coi local server
là staging, không bỏ qua identity/authorization trước sync dữ liệu thật.
