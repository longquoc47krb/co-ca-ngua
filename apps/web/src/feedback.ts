import { sfx } from './sound';

/** Tiếng bấm chung cho mọi nút; ô chọn (nhân vật, áo) có tiếng riêng. Gọi một lần lúc khởi động. */
export function installFeedback() {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('button, [role="radio"]');
    if (!el || el.dataset.sfx === 'none' || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (el.getAttribute('role') === 'radio') { if (el.getAttribute('aria-checked') !== 'true') sfx.select(); return; }
    sfx.click();
  });
}
