import { Friends, InviteBanner } from './Friends';
import { lazy, Suspense, useEffect } from 'react';
import { startLoading, useLoading } from './preload';
import { Loading } from './screens/Loading';
import { assetsReady, useImage } from './assets';
import { boot } from './session';
import { Home } from './screens/Home';
import { LocalSetup } from './screens/LocalSetup';
import { Match } from './screens/Match';
import { Profile } from './screens/Profile';
import { RecoveryModal } from './screens/RecoveryModal';
import { Room } from './screens/Room';
import { useFarm, Welcome } from './screens/Welcome';
import { preloadCommon, setMusic, setSoundEnabled } from './sound';
import { musicPackOf } from './arena';
import { useGame } from './store';
import { THEME } from './theme';
import { Tour } from './Tour';

// bảng thử lời bình chỉ có trong bản phát triển: bản build không chứa mã này
const AnnouncerDebug = import.meta.env.DEV ? lazy(() => import('./announcer/DebugPanel')) : null;

export default function App() {
  const { booted, profile, room, match, connected, toast, ui, localSeats, localSetup } = useGame();
  useEffect(() => { void boot(); startLoading(); }, []);
  const menuReady = useLoading((s) => s.menu.done);
  const matchReady = useLoading((s) => s.match.done);
  const gate = useLoading((s) => s.gate);
  useEffect(() => setSoundEnabled(ui.sound), [ui.sound]);
  useEffect(() => { void assetsReady().then(preloadCommon); }, []);
  // chưa tải được thì styles.css vẽ nền tạm
  const bg = useImage(THEME.assets.lobbyBackground);
  // đủ bộ Nông trại thì mọi màn ngoài trận đứng trên cùng một đồng cỏ
  const meadow = useFarm();

  // nhạc nền theo nhóm màn hình: sảnh/phòng dùng chung một bài, vào trận đổi bài (không phát lại khi cùng nhóm)
  const inMatch = !!localSeats || (!!profile && !localSetup && !!room && (room.status === 'PLAYING' || room.status === 'CLOSED' || !!match));
  useEffect(() => { if (booted) setMusic(inMatch ? 'match' : 'menu', inMatch ? musicPackOf(match?.arena) : null); }, [booted, inMatch, match?.arena]);

  if (!menuReady) return <Loading stage="menu" />;
  if (!booted) return <div className="center">Đang tải…</div>;
  // vào thẳng trận (nối lại sau khi tải lại trang) khi chưa đủ dữ liệu thì cũng phải đợi
  if (inMatch && !matchReady) return <Loading stage="match" />;
  let screen;
  if (localSeats) screen = <Match />;
  else if (localSetup) screen = <LocalSetup />;
  else if (!profile) screen = <Welcome />;
  else if (room && (room.status === 'PLAYING' || room.status === 'CLOSED' || match)) screen = <Match />;
  else if (room) screen = <Room />;
  else screen = <Home />;

  return (
    <>
      {/* càng gần bàn chơi (thiết lập, phòng chờ) cảnh càng mờ */}
      <div className={`backdrop ${meadow ? 'farm' : ''} ${localSetup || localSeats || room ? 'calm' : ''}`} style={meadow || bg ? { ['--bg-image' as any]: `url(${meadow ?? bg})` } : undefined} aria-hidden />
      {screen}
      {AnnouncerDebug && <Suspense fallback={null}><AnnouncerDebug inMatch={inMatch} /></Suspense>}
      {profile && !connected && !match && !localSetup && <div className="offline">Đang kết nối máy chủ…</div>}
      {profile && ui.profileOpen && <Profile />}
      <RecoveryModal />
      {gate && <Loading stage="match" />}
      <Tour />
      {profile && <Friends />}
      {profile && <InviteBanner />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
