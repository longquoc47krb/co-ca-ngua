/** `?speed=N` tăng tốc trận offline và hoạt ảnh (dùng cho E2E). */
export const SPEED = Math.min(50, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1));
