// Tin nhắn chiến thuật và ping cho đồng đội. Không ảnh hưởng luật chơi; server chỉ chuyển cho đồng đội thật.
import { PING_KINDS, PING_LABELS } from '@ccn/engine';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { emit } from '../net';
import { sfx } from '../sound';
import { mySeatOf, useGame } from '../store';
import { TeamSprite } from './art';

export interface PingShown { id: number; seat: number; kind: string; piece?: number; until: number }
export const usePings = create<{ list: PingShown[] }>(() => ({ list: [] }));
const MAX_SHOWN = 3;
let pid = 0;

/** Nhận từ server (`ping:show`): tự hết hạn theo ttl. */
export function onPing(m: { seat: number; kind: string; piece?: number; ttlMs: number }) {
  const id = ++pid;
  const item: PingShown = { id, seat: m.seat, kind: m.kind, piece: m.piece, until: Date.now() + m.ttlMs };
  usePings.setState((s) => ({ list: [...s.list.slice(-(MAX_SHOWN - 1)), item] }));
  if (m.seat !== mySeatOf(useGame.getState())) sfx.emote();
  setTimeout(() => usePings.setState((s) => ({ list: s.list.filter((p) => p.id !== id) })), m.ttlMs);
}
export const clearPings = () => usePings.setState({ list: [] });

/** Chỉ có nghĩa khi chơi online ở trận 2v2 và còn đồng đội là người thật. */
export function usePingEnabled() {
  return useGame((s) => {
    const m = s.match;
    if (!m?.ruleConfig.teams || s.localSeats) return false;
    const me = mySeatOf(s);
    if (me === null) return false;
    const mate = m.seats.find((x) => x.seat === (me + 2) % 4);
    return mate?.kind === 'human' && s.conn[mate.seat] !== 'offline';
  });
}

export function PingLayer() {
  const list = usePings((s) => s.list);
  const names = useGame((s) => s.match?.seats);
  if (!list.length) return null;
  return (
    <div className="ping-layer" aria-live="polite">
      {list.map((p) => (
        <div key={p.id} className="ping-item" role="status">
          <span className="ping-icon"><TeamSprite atlas="pings" frame="ring" className="ping-ring" width={44} /><TeamSprite atlas="pings" frame={p.kind} className="ping-glyph" width={34}>•</TeamSprite></span>
          <span><b>{names?.find((s) => s.seat === p.seat)?.name ?? 'Đồng đội'}</b><br />{PING_LABELS[p.kind] ?? p.kind}</span>
        </div>
      ))}
    </div>
  );
}

export function PingBar() {
  const enabled = usePingEnabled();
  const [open, setOpen] = useState(false);
  const [cool, setCool] = useState(false);
  useEffect(() => { if (!enabled) setOpen(false); }, [enabled]);
  if (!enabled) return null;
  const send = async (kind: string) => {
    if (cool) return;
    setCool(true);
    setOpen(false);
    const r = await emit('ping:send', { kind });
    if (!r.ok) useGame.getState().say(r.message ?? 'Không gửi được');
    setTimeout(() => setCool(false), 2500);
  };
  return (
    <div className="ping-bar">
      <button type="button" className={`icon-btn ${open ? 'on' : ''}`} aria-label="Tin nhắn cho đồng đội" aria-expanded={open} title="Tin nhắn cho đồng đội" onClick={() => setOpen((v) => !v)}>
        <TeamSprite atlas="pings" frame="caution" width={26}>!</TeamSprite>
      </button>
      {open && (
        <div className="ping-menu" role="menu">
          {PING_KINDS.map((k) => (
            <button key={k} type="button" role="menuitem" className="ping-opt" disabled={cool} onClick={() => void send(k)}>
              <TeamSprite atlas="pings" frame={k} width={24}>•</TeamSprite>{PING_LABELS[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
