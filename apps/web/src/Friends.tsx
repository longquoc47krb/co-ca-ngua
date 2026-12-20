import { CHARACTERS } from '@ccn/engine';
import { FRIEND_LIMITS, type FriendEntry, type FriendRelation, type FriendStats } from '@ccn/protocol';
import { useEffect, useRef, useState } from 'react';
import { closeFriends, friendAction, friendBadge, joinByCode, loadFriends, openChat, useFriends } from './friendsStore';
import { emit } from './net';
import { useGame } from './store';
import { Emote, Glyph, Modal, PHRASES, Portrait, useCopy } from './ui';

export function FriendsButton() {
  const badge = useFriends(friendBadge);
  return (
    <button type="button" className="icon-btn friends-btn" aria-label={badge ? `Bạn bè (${badge} mới)` : 'Bạn bè'} title="Bạn bè" onClick={() => { useFriends.setState({ open: true }); void loadFriends(); }}>
      <Glyph name="users" />{badge > 0 && <i className="friends-badge">{badge}</i>}
    </button>
  );
}

/** Băng mời vào phòng, hiện ở mọi màn hình. */
export function InviteBanner() {
  const invite = useFriends((s) => s.invite);
  if (!invite) return null;
  return (
    <div className="invite-banner" role="alertdialog" aria-label="Lời mời vào phòng">
      <span><b>{invite.name}</b> mời bạn vào phòng {invite.code}</span>
      <button className="btn small primary" onClick={() => void joinByCode(invite.code)}>Vào phòng</button>
      <button className="btn small ghost" onClick={() => useFriends.setState({ invite: null })}>Để sau</button>
    </div>
  );
}

function Stats({ pid, onClose }: { pid: string; onClose: () => void }) {
  const [stats, setStats] = useState<FriendStats | null>(null);
  useEffect(() => { void emit('friends:stats', { pid }).then((r) => r.ok && setStats(r.stats)); }, [pid]);
  return (
    <div className="friend-stats">
      <div className="row between"><h3>{stats?.name ?? 'Đang tải…'}</h3><button className="btn small" onClick={onClose}>Đóng</button></div>
      {stats && (
        <dl>
          <dt>Số trận</dt><dd>{stats.games}</dd>
          <dt>Thắng</dt><dd>{stats.wins} ({stats.games ? Math.round((stats.wins / stats.games) * 100) : 0}%)</dd>
          <dt>Quân đã đá</dt><dd>{stats.captures}</dd>
          <dt>Nhân vật hay chọn</dt>
          <dd>{stats.favorite ? <><Portrait id={stats.favorite} size={28} /> {CHARACTERS[stats.favorite].name}</> : 'Chưa có'}</dd>
        </dl>
      )}
    </div>
  );
}

function Chat({ pid, name }: { pid: string; name: string }) {
  const messages = useFriends((s) => s.messages);
  const [text, setText] = useState('');
  const [emotes, setEmotes] = useState(false);
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);
  const send = async (body: { text?: string; emoteId?: number }) => {
    const r = await emit('friends:send', { pid, ...body });
    if (!r.ok) useGame.getState().say(r.message);
  };
  return (
    <div className="friend-chat">
      <div className="row between"><h3>{name}</h3><button className="btn small" onClick={() => { useFriends.setState({ chat: null, messages: [] }); void loadFriends(); }}><Glyph name="back" /> Danh sách</button></div>
      <ul aria-label={`Tin nhắn với ${name}`}>
        {messages.length === 0 && <li className="muted">Chưa có tin nhắn nào.</li>}
        {messages.map((m) => (
          <li key={m.id} className={m.mine ? 'mine' : ''} title={new Date(m.at).toLocaleString('vi')}>
            {m.inviteCode ? (
              <span className="bubble-invite">{m.mine ? 'Bạn đã mời vào phòng' : 'Mời bạn vào phòng'} <b>{m.inviteCode}</b>
                {!m.mine && <button className="btn small primary" onClick={() => void joinByCode(m.inviteCode!)}>Vào</button>}</span>
            ) : m.emoteId !== undefined ? <span>{m.emoteId < 8 ? <Emote id={m.emoteId} /> : PHRASES[m.emoteId - 8]}</span> : <span>{m.text}</span>}
          </li>
        ))}
        <li ref={end} aria-hidden />
      </ul>
      {emotes && <div className="friend-emotes">{[0, 1, 2, 3, 4, 5, 6, 7].map((id) => <button key={id} type="button" className="icon-btn" aria-label={`Biểu cảm ${id + 1}`} onClick={() => { setEmotes(false); void send({ emoteId: id }); }}><Emote id={id} /></button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; void send({ text }); setText(''); }}>
        <button type="button" className="icon-btn" aria-label="Biểu cảm" aria-expanded={emotes} onClick={() => setEmotes((v) => !v)}><Glyph name="chat" /></button>
        <input value={text} maxLength={FRIEND_LIMITS.textLength} placeholder="Nhắn gì đó…" aria-label="Tin nhắn" onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn primary" disabled={!text.trim()}>Gửi</button>
      </form>
    </div>
  );
}

const RELATION: Record<FriendRelation, string> = { none: 'Kết bạn', friend: 'Đã là bạn', outgoing: 'Đã gửi lời mời', incoming: 'Chấp nhận' };
interface Found { pid: string; name: string; relation: FriendRelation }

function Search() {
  const me = useGame((s) => s.profile)!;
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [copied, copy] = useCopy();
  const run = async () => {
    const r = await emit('friends:search', { q });
    if (r.ok) setFound(r.results); else useGame.getState().say(r.message);
  };
  return (
    <>
      <p className="friend-me">ID của bạn: <b>{me.publicId}</b> <button className="btn small" onClick={() => copy(me.publicId)}>{copied ? 'Đã chép' : 'Chép ID'}</button></p>
      <form className="row" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <input value={q} maxLength={40} placeholder="Nhập ID hoặc tên (từ 2 ký tự)" aria-label="Tìm theo ID hoặc tên" onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className="btn primary" disabled={q.trim().length < 2}>Tìm</button>
      </form>
      {found && (
        <ul className="friend-list">
          {found.length === 0 && <li className="muted">Không tìm thấy ai.</li>}
          {found.map((f) => (
            <li key={f.pid}>
              <span className="grow"><b>{f.name}</b><small>{f.pid}</small></span>
              <button className="btn small" disabled={f.relation === 'friend' || f.relation === 'outgoing'}
                onClick={async () => { const r = await friendAction('friends:add', { pid: f.pid }); if (r.ok) setFound((list) => list!.map((x) => (x.pid === f.pid ? { ...x, relation: r.relation } : x))); }}>
                {RELATION[f.relation]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function FriendRowView({ f, onStats }: { f: FriendEntry; onStats: () => void }) {
  const inRoom = useGame((s) => !!s.room);
  const [confirm, setConfirm] = useState(false);
  return (
    <li>
      <i className={`dot ${f.online ? 'on' : ''}`} aria-label={f.online ? 'Trực tuyến' : 'Ngoại tuyến'} />
      <span className="grow"><b>{f.name}</b><small>{f.pid}</small></span>
      {inRoom && <button className="btn small primary" onClick={async () => { const r = await friendAction('friends:invite', { pid: f.pid }); if (r.ok) useGame.getState().say(`Đã mời ${f.name}`); }}>Mời</button>}
      <button className="btn small" onClick={() => void openChat(f.pid, f.name)}>Nhắn{f.unread > 0 && <i className="friends-badge">{f.unread}</i>}</button>
      <button className="btn small" onClick={onStats}>Thống kê</button>
      <button className="btn small ghost" onClick={() => (confirm ? void friendAction('friends:remove', { pid: f.pid }) : setConfirm(true))} onBlur={() => setConfirm(false)}>{confirm ? 'Xóa cả tin nhắn?' : 'Xóa'}</button>
    </li>
  );
}

export function Friends() {
  const { open, chat, list } = useFriends();
  const [tab, setTab] = useState<'friends' | 'search' | 'requests'>('friends');
  const [stats, setStats] = useState<string | null>(null);
  if (!open) return null;
  return (
    <Modal title="Bạn bè" wide onClose={closeFriends}>
      {chat ? <Chat key={chat.pid} {...chat} /> : stats ? <Stats pid={stats} onClose={() => setStats(null)} /> : (
        <>
          <div className="row friend-tabs" role="tablist">
            {([['friends', `Bạn bè (${list.friends.length})`], ['search', 'Tìm bạn'], ['requests', `Lời mời (${list.incoming.length})`]] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={`btn small ${tab === id ? 'primary' : ''}`} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          {tab === 'search' && <Search />}
          {tab === 'friends' && (
            <ul className="friend-list">
              {list.friends.length === 0 && <li className="muted">Chưa có bạn nào. Vào "Tìm bạn" để tìm theo ID hoặc tên.</li>}
              {list.friends.map((f) => <FriendRowView key={f.pid} f={f} onStats={() => setStats(f.pid)} />)}
            </ul>
          )}
          {tab === 'requests' && (
            <ul className="friend-list">
              {list.incoming.length + list.outgoing.length === 0 && <li className="muted">Không có lời mời nào.</li>}
              {list.incoming.map((f) => (
                <li key={f.pid}><span className="grow"><b>{f.name}</b><small>{f.pid} · muốn kết bạn</small></span>
                  <button className="btn small primary" onClick={() => void friendAction('friends:respond', { pid: f.pid, accept: true })}>Chấp nhận</button>
                  <button className="btn small ghost" onClick={() => void friendAction('friends:respond', { pid: f.pid, accept: false })}>Từ chối</button></li>
              ))}
              {list.outgoing.map((f) => (
                <li key={f.pid}><span className="grow"><b>{f.name}</b><small>{f.pid} · đang chờ trả lời</small></span>
                  <button className="btn small ghost" onClick={() => void friendAction('friends:remove', { pid: f.pid })}>Rút lại</button></li>
              ))}
            </ul>
          )}
        </>
      )}
    </Modal>
  );
}
