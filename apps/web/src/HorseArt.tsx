import { useEffect, useState } from 'react';
import { findOutfit } from '@ccn/engine';
import { assetsReady } from './assets';
import { useLooks } from './looks';
import { piecePreview } from './pieceArt';
import { THEME } from './theme';

/** Con ngựa đang mặc áo `value` ('' = ngựa mặc định màu ghế). */
export function HorseArt({ seat = 0, value, size = 128, className = '' }: { seat?: number; value: string; size?: number; className?: string }) {
  const look = useLooks()[seat];
  const outfit = findOutfit(THEME, value);
  const asset = outfit?.asset ?? THEME.assets.piece;
  const color = outfit?.color ?? look.color;
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void assetsReady().then(() => piecePreview(asset, color, size)).then((v) => live && setUrl(v));
    return () => { live = false; };
  }, [asset, color, size]);
  return url
    ? <img className={`horse ${className}`} src={url} alt="" />
    : <span className={`horse blank ${className}`} aria-hidden style={{ background: color }} />;
}
