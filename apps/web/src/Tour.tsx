// Tour cho người chơi mới: khoanh sáng từng chỗ trên màn đang mở. Không chặn thao tác; người chơi bấm thẳng vào game vẫn được.
import { useEffect, useState } from 'react';
import { create } from 'zustand';

interface Step { target: string; title: string; text: string }
/** `screen` là phần tử cho biết đang ở màn nào; tour đầu tiên chưa xem mà đúng màn thì hiện. */
const TOURS: { id: string; screen: string; steps: Step[] }[] = [
  { id: 'match', screen: '.match', steps: [
    { target: '.match .board-area', title: 'Bàn cờ', text: 'Tung được quân nào đi được thì quân đó phát sáng, chạm vào để đi. Đá quân đối thủ bằng cách dừng đúng ô họ đang đứng.' },
    { target: '.match .actionbar', title: 'Nút hành động', text: 'Tung xúc xắc ở đây. Trận có vật phẩm và kỹ năng thì chúng cũng nằm ở khu này.' },
    { target: '.match .self', title: 'Thẻ của bạn', text: 'Số quân trong chuồng và đã về đích. Chạm thẻ để xem chi tiết.' },
    { target: '.match .tools', title: 'Trợ giúp', text: 'Nút chữ i mở hướng dẫn đầy đủ. Nút menu để chỉnh âm thanh hoặc rời trận.' },
  ] },
  { id: 'home', screen: '.lobby.home', steps: [
    { target: '.home .quick', title: 'Chơi nhanh', text: 'Vào ngay một trận với ba máy. Đổi chế độ ở dòng "Tùy chỉnh chơi nhanh".' },
    { target: '.home .tiles', title: 'Chơi với bạn bè', text: 'Tạo phòng rồi gửi mã, hoặc nhập mã để vào phòng của bạn mình. Nhân vật và hướng dẫn cũng ở đây.' },
    { target: '.home .lobby-show', title: 'Ngựa của bạn', text: 'Bấm "Đổi áo" để chọn bờm, màu lông, màu áo và kiểu áo.' },
  ] },
  { id: 'welcome', screen: '.wf, .lobby.welcome', steps: [
    { target: '.wf-actions, .welcome .lobby-actions', title: 'Chào bạn!', text: 'Chơi online để gặp bạn bè, hoặc "Chơi với máy" để tập trước, không cần mạng.' },
    { target: '.help-open', title: 'Hướng dẫn', text: 'Luật chơi, nhân vật và vật phẩm đều nằm ở đây.' },
  ] },
];

const KEY = 'ccn.tour';
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const useDone = create<{ done: string[] }>(() => ({ done: read() }));
const save = (done: string[]) => { useDone.setState({ done }); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* chế độ riêng tư */ } };
export const restartTour = () => save([]);

export function Tour() {
  const done = useDone((s) => s.done);
  const [view, setView] = useState<{ id: string; at: number } | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  const pending = TOURS.some((t) => !done.includes(t.id));
  useEffect(() => {
    if (!pending) return;
    // màn hình đổi và bố cục co giãn: đo lại đều đặn thay vì móc vào từng màn
    const look = () => {
      const covered = document.querySelector('.modal, .loading, .wf-loading');
      const tour = covered ? undefined : TOURS.find((t) => !done.includes(t.id) && document.querySelector(t.screen));
      setView((v) => (tour ? (v?.id === tour.id ? v : { id: tour.id, at: 0 }) : null));
    };
    look();
    const timer = setInterval(look, 400);
    return () => clearInterval(timer);
  }, [done, pending]);
  const tour = TOURS.find((t) => t.id === view?.id);
  const step = tour?.steps[view!.at];
  useEffect(() => {
    if (!step) return;
    const measure = () => {
      const r = document.querySelector(step.target)?.getBoundingClientRect() ?? null;
      setBox((b) => (b && r && b.x === r.x && b.y === r.y && b.width === r.width && b.height === r.height ? b : r));
    };
    measure();
    const timer = setInterval(measure, 250);
    return () => clearInterval(timer);
  }, [step]);
  if (!tour || !step || pending === false || done.includes(tour.id)) return null;
  const last = view!.at === tour.steps.length - 1;
  const next = () => (last ? save([...done, tour.id]) : setView({ id: tour.id, at: view!.at + 1 }));
  // thẻ lời dẫn nằm ở nửa màn còn lại để không che chỗ đang khoanh
  const top = !!box && box.y + box.height / 2 > innerHeight / 2;
  return (
    <>
      {box && <div className="tour-ring" aria-hidden style={{ left: box.x, top: box.y, width: box.width, height: box.height }} />}
      <div className={`tour-card ${top ? 'top' : ''}`} role="dialog" aria-label={`Hướng dẫn nhanh: ${step.title}`}>
        <b>{step.title}</b> <span className="muted">{view!.at + 1}/{tour.steps.length}</span>
        <p>{step.text}</p>
        <div className="row">
          <button type="button" className="btn ghost" onClick={() => save(TOURS.map((t) => t.id))}>Bỏ qua</button>
          <button type="button" className="btn primary" onClick={next}>{last ? 'Xong' : 'Tiếp'}</button>
        </div>
      </div>
    </>
  );
}
