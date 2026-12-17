import { seatLooks } from '@ccn/engine';
import { Looks } from '../looks';
import { THEME } from '../theme';
import { useRef, useState } from 'react';
import { CHARACTERS, SKILLS } from '@ccn/engine';
import { emit } from '../net';
import { saveOutfit } from '../outfit';
import { OutfitPicker } from '../OutfitPicker';
import { mySeatOf, useGame } from '../store';
import { DiceSelect, SeatBadge, PRESET_HELP, PRESET_LABEL, useCopy, useNow } from '../ui';

export function Room() {
  const room = useGame((s) => s.room)!;
  const profile = useGame((s) => s.profile)!;
  const chat = useGame((s) => s.chat);
  const say = useGame((s) => s.say);
  const me = mySeatOf({ profile, match: null, room, localSeats: null });
  const isHost = room.hostPid === profile.publicId;
  const [copied, copy] = useCopy();
  const [text, setText] = useState('');
  const now = useNow(500);
  const chatRef = useRef<HTMLDivElement>(null);
  const call = async (ev: string, data: object = {}) => { const r = await emit(ev, data); if (!r.ok) say(r.message ?? 'Không thực hiện được'); return r; };
  const mine = room.seats.find((s) => s.pid === profile.publicId);
  const myReady = mine?.ready ?? false;
  const humans = room.seats.filter((s) => s.kind === 'human').length;
  const filled = room.seats.filter((s) => s.kind).length;
  const checking = room.status === 'READY_CHECK';
  const left = room.readyDeadline ? Math.max(0, Math.ceil((room.readyDeadline - now) / 1000)) : 0;

  const looks = seatLooks(THEME, room.seats.filter((s) => s.kind));

  const send = async () => { const t = text.trim(); if (!t) return; setText(''); await call('chat:send', { text: t }); setTimeout(() => chatRef.current?.scrollTo(0, 1e6), 50); };

  return (
    <Looks.Provider value={looks}>
    <div className="page">
      <header className="topbar">
        <div><b>{room.name}</b></div>
        <div className="row">
          <span className="code-chip" title="Mã mời">{room.inviteCode}</span>
          <button className="btn" onClick={() => copy(room.inviteCode)}>{copied ? 'Đã chép' : 'Chép mã'}</button>
        </div>
        <button className="btn" onClick={() => call('room:leave')}>Rời phòng</button>
      </header>

      <div className="grid2">
        <section className="card">
          <h2>Người chơi ({filled}/{room.settings.maxPlayers})</h2>
          <ul className="seats">
            {room.seats.map((s) => (
              <li key={s.seat} className={s.empty === 'closed' ? 'closed' : ''}>
                <SeatBadge seat={s.seat} size={28} />
                {s.kind ? (
                  <>
                    <div className="grow">
                      <b>{s.name}</b> {s.pid === room.hostPid && <span className="tag">Chủ phòng</span>} {s.pid === profile.publicId && <span className="tag">Bạn</span>}
                      <div className="muted">{s.kind === 'bot' ? `Máy · ${s.level === 'medium' ? 'Vừa' : 'Dễ'}` : s.online ? 'Trực tuyến' : 'Mất kết nối'}</div>
                    </div>
                    {room.settings.characters && s.pid === profile.publicId && !checking ? (
                      <select aria-label="Nhân vật của bạn" value={s.character ?? ''} onChange={(e) => call('room:character', { characterId: e.target.value })}>
                        {!s.character && <option value="">Ngẫu nhiên</option>}
                        {Object.values(CHARACTERS).map((c) => <option key={c.id} value={c.id} title={SKILLS[c.skill].description}>{c.name} · {SKILLS[c.skill].name}</option>)}
                      </select>
                    ) : room.settings.characters && (
                      <span className="muted">{s.character ? CHARACTERS[s.character].name : 'Ngẫu nhiên'}</span>
                    )}
                    <span className={`ready ${s.ready ? 'on' : ''}`}>{s.ready ? 'Sẵn sàng' : 'Chờ'}</span>
                    {isHost && s.pid !== profile.publicId && !checking && <button className="btn small" onClick={() => call('room:kick', { seat: s.seat })}>Mời ra</button>}
                  </>
                ) : s.empty === 'closed' ? (
                  <div className="grow muted">Ghế đóng</div>
                ) : (
                  <>
                    <div className="grow muted">Ghế trống</div>
                    {isHost && !checking && (
                      <>
                        <button className="btn small" onClick={() => call('room:addBot', { difficulty: 'easy', seat: s.seat })}>+ Máy Dễ</button>
                        <button className="btn small" onClick={() => call('room:addBot', { difficulty: 'medium', seat: s.seat })}>+ Máy Vừa</button>
                      </>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>

          {mine && !checking && (
            <OutfitPicker seat={mine.seat} title="Ngựa của bạn" value={mine.outfit ?? ''} taken={room.seats.filter((s) => s.seat !== mine.seat).map((s) => s.outfit)}
              onChange={(id) => { saveOutfit(0, id); void call('room:outfit', { outfitId: id }); }} />
          )}
          <div className="bot-colors">
          {isHost && !checking && room.seats.filter((s) => s.kind === 'bot').map((bot) => (
            <OutfitPicker key={bot.seat} compact seat={bot.seat} title={bot.name ?? 'Máy'} value={bot.outfit ?? ''} taken={room.seats.filter((s) => s.seat !== bot.seat).map((s) => s.outfit)}
              onChange={(id) => { void call('room:outfit', { outfitId: id, seat: bot.seat }); }} />
          ))}
          </div>

          {checking ? (
            <div className="readycheck">
              <p>Mọi người bấm <b>Sẵn sàng</b> trong {left} giây, ai không bấm sẽ bị mời ra.</p>
              <button className={`btn big ${myReady ? '' : 'primary'}`} onClick={() => call('room:ready', { ready: !myReady })}>{myReady ? 'Hủy sẵn sàng' : 'Sẵn sàng!'}</button>
            </div>
          ) : isHost ? (
            <button className="btn primary big" disabled={filled < 2} onClick={() => call('room:start')}>{filled < 2 ? 'Cần ít nhất 2 người chơi' : humans > 1 ? 'Bắt đầu (kiểm tra sẵn sàng)' : 'Bắt đầu trận'}</button>
          ) : (
            <button className={`btn big ${myReady ? '' : 'primary'}`} onClick={() => call('room:ready', { ready: !myReady })}>{myReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}</button>
          )}
          {me === null && <p className="muted">Bạn chưa có ghế.</p>}
        </section>

        <section className="card">
          <h2>Thiết lập</h2>
          <label>Luật
            <select disabled={!isHost || checking} value={room.settings.rulePreset} onChange={(e) => call('room:settings', { rulePreset: e.target.value })}>
              {Object.entries(PRESET_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <DiceSelect disabled={!isHost || checking} value={room.settings.dice} onChange={(dice) => call('room:settings', { dice })} />
          <p className="hint">{PRESET_HELP[room.settings.rulePreset][room.settings.dice]}</p>
          <label>Số người tối đa
            <select disabled={!isHost || checking} value={room.settings.maxPlayers} onChange={(e) => call('room:settings', { maxPlayers: Number(e.target.value) })}>
              <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
            </select>
          </label>
          <label className="check"><input type="checkbox" disabled={!isHost || checking} checked={room.settings.isPrivate} onChange={(e) => call('room:settings', { isPrivate: e.target.checked })} /> Phòng riêng (không hiện trong danh sách)</label>
          <label className="check"><input type="checkbox" disabled={!isHost || checking} checked={room.settings.stopOnFirstWinner} onChange={(e) => call('room:settings', { stopOnFirstWinner: e.target.checked })} /> Dừng khi có người thắng</label>
          <label className="check"><input type="checkbox" disabled={!isHost || checking} checked={room.settings.characters} onChange={(e) => call('room:settings', { characters: e.target.checked })} /> Nhân vật & kỹ năng</label>
          <label className="check"><input type="checkbox" disabled={!isHost || checking} checked={room.settings.items} onChange={(e) => call('room:settings', { items: e.target.checked })} /> Vật phẩm</label>
          {!isHost && <p className="hint">Chỉ chủ phòng đổi được thiết lập.</p>}

          <h2>Trò chuyện</h2>
          <div className="chatlog" ref={chatRef}>
            {chat.length === 0 && <span className="muted">Chưa có tin nhắn.</span>}
            {chat.map((m, i) => <div key={i}><b>{m.name}:</b> {m.text}</div>)}
          </div>
          <div className="row">
            <input value={text} maxLength={120} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Nhắn gì đó…" />
            <button className="btn" onClick={send}>Gửi</button>
          </div>
        </section>
      </div>
    </div>
    </Looks.Provider>
  );
}
