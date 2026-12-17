# Hướng dẫn cho Codex — Game Asset Production

Đọc `docs/assets/ASSET_CONTRACT.md` trước khi làm bất cứ việc gì.

1. Lấy request có `status: "REQUESTED"` trong `docs/assets/ASSET_REQUESTS.json`, theo thứ tự milestone rồi priority. **Không làm request `DRAFT`.**
2. Chỉ ghi vào `assets/source/`, `assets/runtime/` và `docs/assets/ASSET_MANIFEST.json`.
3. Không sửa code, không sửa file requests.
4. Chạy `pnpm assets:validate` trước khi đặt `status: "READY"`.
5. Thiếu thông tin hoặc không làm được: tạo entry `WIP`, `files: []`, ghi lý do vào `notes`.
