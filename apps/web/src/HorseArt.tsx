import { useEffect, useState } from 'react';
import { findOutfit, pieceSources } from '@ccn/engine';
import { assetsReady } from './assets';
import { useLooks } from './looks';
import { layersKey, piecePreview } from './pieceArt';
import { THEME } from './theme';

/** Con ngựa đã ghép theo `value` ('' = ngựa mặc định màu ghế). */
export function HorseArt({ seat = 0, value, size = 128, className = '' }: { seat?: number; value: string; size?: number; className?: string }) {
  const look = useLooks()[seat];
  const color = look.custom ? look.color : findOutfit(THEME, value)?.color ?? look.color;
  const [source] = pieceSources(THEME, { ...look, color, outfit: value });
  const key = layersKey(source.layers);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void assetsReady().then(() => piecePreview(source.layers, size)).then((v) => live && setUrl(v));
    return () => { live = false; };
  }, [key, size]);
  return url
    ? <img className={`horse ${className}`} src={url} alt="" />
    : <span className={`horse blank ${className}`} aria-hidden style={{ background: color }} />;
}
