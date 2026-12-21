// Chế độ thử nghiệm bị ẩn (không có nút trên giao diện). Hai cách mở khóa:
//   máy tính: console `ccn.sandbox()` (khóa lại: `ccn.sandbox(false)`), trong trận nhấn F2
//   điện thoại: ở màn "Chơi với máy" chạm 7 lần liền vào tiêu đề (chạm 7 lần nữa để tắt), trong trận chạm nút tia sét
// Trạng thái chỉ nhớ trong tab hiện tại (sessionStorage).
const KEY = 'ccn.sandbox';

export const sandboxUnlocked = (): boolean => {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
};

export function setSandbox(on: boolean) {
  try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* chế độ riêng tư */ }
}

/** Đếm chạm liên tiếp: ngừng quá `gapMs` thì đếm lại. Trả về số chạm còn thiếu; 0 là đủ (và đếm lại từ đầu). */
export function tapCounter(needed = 7, gapMs = 1500) {
  let count = 0, last = -Infinity;
  return (now: number) => {
    count = now - last > gapMs ? 1 : count + 1;
    last = now;
    const left = needed - count;
    if (left <= 0) count = 0;
    return Math.max(0, left);
  };
}

export function installSandboxGate() {
  (window as unknown as { ccn?: unknown }).ccn = {
    sandbox(on = true) {
      setSandbox(on);
      return on
        ? 'Đã mở khóa chế độ thử nghiệm. Vào "Chơi với máy" và bắt đầu trận mới; trong trận nhấn F2 để mở bảng.'
        : 'Đã khóa chế độ thử nghiệm.';
    },
  };
}
