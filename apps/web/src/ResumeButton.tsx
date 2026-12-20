import { useState } from 'react';
import { resumeLocal } from './local';
import { useSaved } from './localSave';
import { gateMatch } from './preload';
import { useGame } from './store';
import { Glyph } from './ui';

/** Hiện khi còn trận offline đang dở. */
export function ResumeButton({ className = 'btn primary' }: { className?: string }) {
  const round = useSaved((s) => s.round);
  const [busy, setBusy] = useState(false);
  if (round === null) return null;
  const go = async () => {
    setBusy(true);
    await gateMatch();
    if (!resumeLocal()) useGame.getState().say('Không khôi phục được trận cũ vì dữ liệu game đã thay đổi.');
    setBusy(false);
  };
  return <button type="button" className={`${className} resume`} disabled={busy} onClick={go}><Glyph name="next" /> Chơi tiếp trận đang dở · vòng {round}</button>;
}
