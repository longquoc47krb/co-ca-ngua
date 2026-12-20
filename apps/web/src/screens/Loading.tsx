import { useEffect, useState } from 'react';
import { useImage } from '../assets';
import { retryLoading, useLoading, type StageName } from '../preload';
import { THEME } from '../theme';
import { FarmStage, Wordmark } from './Welcome';

const TIPS = [
  'Ô an toàn ở bốn góc: quân đứng đó không bị đá.',
  'Đá quân đối thủ được tung tiếp một lượt.',
  'Kỹ năng chưa dùng được sẽ ghi lý do ngay trên nút.',
  'Đồng đội 2v2: ai về hết thì đi giúp quân của bạn mình.',
  'Đá đủ 2 quân để lên cấp và nâng trần năng lượng.',
];

export function Loading({ stage }: { stage: StageName }) {
  const { loaded, total, error } = useLoading((s) => s[stage]);
  const meadow = useImage(THEME.assets.welcomeBackground);
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length));
  useEffect(() => { const t = setInterval(() => setTip((i) => (i + 1) % TIPS.length), 4000); return () => clearInterval(t); }, []);
  const percent = total ? Math.min(100, Math.floor((loaded / total) * 100)) : 0;
  return (
    <div className="loading" style={meadow ? { backgroundImage: `url(${meadow})` } : undefined}>
      <Wordmark />
      <FarmStage outfit="" />
      <div className="loading-box">
        <div className="loading-bar" role="progressbar" aria-label={stage === 'menu' ? 'Đang tải game' : 'Đang chuẩn bị bàn cờ'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <i style={{ width: `${percent}%` }} />
        </div>
        {error ? (
          <>
            <p role="alert">Tải chưa đủ dữ liệu. Kiểm tra mạng rồi thử lại.</p>
            <button className="btn primary big" onClick={retryLoading}>Thử lại</button>
          </>
        ) : (
          <>
            <p><b>{stage === 'menu' ? 'Đang tải game' : 'Đang chuẩn bị bàn cờ'}… {percent}%</b></p>
            <p className="loading-tip">{TIPS[tip]}</p>
          </>
        )}
      </div>
    </div>
  );
}
