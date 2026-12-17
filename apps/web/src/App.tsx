import { useEffect } from 'react';
import { boot } from './session';
import { Home } from './screens/Home';
import { LocalSetup } from './screens/LocalSetup';
import { Match } from './screens/Match';
import { Profile } from './screens/Profile';
import { RecoveryModal } from './screens/RecoveryModal';
import { Room } from './screens/Room';
import { Welcome } from './screens/Welcome';
import { useGame } from './store';

export default function App() {
  const { booted, profile, room, match, connected, toast, ui, localSeats, localSetup } = useGame();
  useEffect(() => { void boot(); }, []);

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
      {screen}
      {profile && !connected && !match && !localSetup && <div className="offline">Đang kết nối máy chủ…</div>}
      {profile && ui.profileOpen && <Profile />}
      <RecoveryModal />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
