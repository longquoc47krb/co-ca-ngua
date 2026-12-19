import { useEffect } from 'react';
import { assetsReady, useImage } from './assets';
import { boot } from './session';
import { Home } from './screens/Home';
import { LocalSetup } from './screens/LocalSetup';
import { Match } from './screens/Match';
import { Profile } from './screens/Profile';
import { RecoveryModal } from './screens/RecoveryModal';
import { Room } from './screens/Room';
import { Welcome } from './screens/Welcome';
import { preloadCommon, setMusic, setSoundEnabled } from './sound';
import { useGame } from './store';
import { THEME } from './theme';

export default function App() {
  const { booted, profile, room, match, connected, toast, ui, localSeats, localSetup } = useGame();
  useEffect(() => { void boot(); }, []);
  useEffect(() => setSoundEnabled(ui.sound), [ui.sound]);
  useEffect(() => { void assetsReady().then(preloadCommon); }, []);
  // chưa tải được thì styles.css vẽ nền tạm
  const bg = useImage(THEME.assets.lobbyBackground);

  // nhạc nền theo nhóm màn hình: sảnh/phòng dùng chung một bài, vào trận đổi bài (không phát lại khi cùng nhóm)
  const inMatch = !!localSeats || (!!profile && !localSetup && !!room && (room.status === 'PLAYING' || room.status === 'CLOSED' || !!match));
  useEffect(() => { if (booted) setMusic(inMatch ? 'match' : 'menu'); }, [booted, inMatch]);

  if (!booted) return <div className="center">Đang tải…</div>;
  let screen;
  if (localSeats) screen = <Match />;
  else if (localSetup) screen = <LocalSetup />;
  else if (!profile) screen = <Welcome />;
  else if (room && (room.status === 'PLAYING' || room.status === 'CLOSED' || match)) screen = <Match />;
  else if (room) screen = <Room />;
  else screen = <Home />;

  return (
    <>
      <div className="backdrop" style={bg ? { ['--bg-image' as any]: `url(${bg})` } : undefined} aria-hidden />
      {screen}
      {profile && !connected && !match && !localSetup && <div className="offline">Đang kết nối máy chủ…</div>}
      {profile && ui.profileOpen && <Profile />}
      <RecoveryModal />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
