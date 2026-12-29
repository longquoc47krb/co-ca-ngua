import { describe, expect, it } from 'vitest';
import { storageProblem } from '../src/config';

describe('kiểm tra nơi lưu khi khởi động', () => {
  it('máy chủ thật (Render hoặc production) mà thiếu DATABASE_URL thì báo lỗi', () => {
    expect(storageProblem({ RENDER: 'true' }, [], false)).toMatch(/DATABASE_URL/);
    expect(storageProblem({ NODE_ENV: 'production' }, [], false)).toMatch(/DATABASE_URL/);
  });
  it('có DATABASE_URL thì ổn', () => {
    expect(storageProblem({ RENDER: 'true' }, [], true)).toBeNull();
  });
  it('máy dev (không phải máy chủ thật) vẫn lưu file được', () => {
    expect(storageProblem({}, [], false)).toBeNull();
    expect(storageProblem({ NODE_ENV: 'development' }, [], false)).toBeNull();
  });
  it('chủ động chọn file, tắt lưu hoặc cho phép thì bỏ qua', () => {
    expect(storageProblem({ RENDER: 'true', CCN_STORE: 'json' }, [], false)).toBeNull();
    expect(storageProblem({ RENDER: 'true' }, ['--store=json'], false)).toBeNull();
    expect(storageProblem({ RENDER: 'true', CCN_PERSIST: '0' }, [], false)).toBeNull();
    expect(storageProblem({ RENDER: 'true', CCN_ALLOW_FILE_STORE: '1' }, [], false)).toBeNull();
  });
});
