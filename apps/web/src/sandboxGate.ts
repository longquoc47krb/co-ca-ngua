// Chế độ thử nghiệm bị ẩn: phải nhập lệnh trong console của trình duyệt mới mở khóa (không có nút trên giao diện).
//   ccn.sandbox()        mở khóa; các trận offline bắt đầu sau đó sẽ có bảng thử nghiệm (F2)
//   ccn.sandbox(false)   khóa lại
// Trạng thái chỉ nhớ trong tab hiện tại (sessionStorage).
const KEY = 'ccn.sandbox';

export const sandboxUnlocked = (): boolean => {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
};

export function installSandboxGate() {
  (window as unknown as { ccn?: unknown }).ccn = {
    sandbox(on = true) {
      try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* chế độ riêng tư */ }
      return on
        ? 'Đã mở khóa chế độ thử nghiệm. Vào "Chơi offline" và bắt đầu trận mới; trong trận nhấn F2 để mở bảng.'
        : 'Đã khóa chế độ thử nghiệm.';
    },
  };
}
