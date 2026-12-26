// Xem trước tuyệt chiêu: sân nhỏ diễn lại chiêu trên đường chạy, và phát lại cảnh cut-in dùng trong trận.
import { useEffect, useState } from 'react';
import { CHARACTERS, SKILLS } from '@ccn/engine';
import { assets, imageUrl } from './assets';
import { CinematicOverlay } from './cinematic/CinematicOverlay';
import { cinematicManager, useCinematic } from './cinematic/manager';
import { prefersReducedMotion } from './cinematic/settings';
import { HorseArt } from './HorseArt';
import { demoLength, demoState, skillDemo } from './skillDemo';
import { preloadSkillSounds } from './sound';
import { THEME } from './theme';
import { Modal } from './ui';

const STEP_MS = 1900;

/** Chạy một lần spritesheet hiệu ứng (asset `theme.fx`); chưa có asset thì vòng sáng tạm. */
function FxSprite({ name, left }: { name: string; left: string }) {
  const id = THEME.fx[name] ?? '';
  const [url, setUrl] = useState<string | null>(null);
  const [frame, setFrame] = useState(0);
  const meta = assets.get(id)?.meta as { width: number; height: number; frameWidth: number; frameHeight: number; frames: number; fps: number } | undefined;
  useEffect(() => { let live = true; void imageUrl(id).then((v) => live && setUrl(v)).catch(() => undefined); return () => { live = false; }; }, [id]);
  useEffect(() => {
    if (!url || !meta) return;
    const timer = setInterval(() => setFrame((f) => f + 1), 1000 / meta.fps);
    return () => clearInterval(timer);
  }, [url, meta]);
  if (!url || !meta) return <i className="demo-fx ring" style={{ left }} />;
  if (frame >= meta.frames) return null;
  const cols = meta.width / meta.frameWidth, rows = meta.height / meta.frameHeight;
  const pos = (i: number, n: number) => (n > 1 ? (i / (n - 1)) * 100 : 0);
  return <i className="demo-fx" style={{ left, backgroundImage: `url(${url})`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${pos(frame % cols, cols)}% ${pos(Math.floor(frame / cols), rows)}%` }} />;
}

export function SkillPreview({ characterId, onClose }: { characterId: string; onClose: () => void }) {
  const character = CHARACTERS[characterId];
  const skill = SKILLS[character.skill];
  const demo = skillDemo(skill);
  const [n, setN] = useState(0);
  const [round, setRound] = useState(0);
  const playing = useCinematic((s) => !!s.run);

  useEffect(() => { preloadSkillSounds(); return () => cinematicManager.reset(); }, []);
  // tự chạy từng bước; đang chiếu cut-in thì đợi
  useEffect(() => {
    if (!demo || playing || n >= demo.steps.length) return;
    const timer = setTimeout(() => setN(n + 1), n ? STEP_MS : 700);
    return () => clearTimeout(timer);
  }, [n, round, playing, demo?.steps.length]);

  const cutin = () => void cinematicManager.play({ seat: 0, skillId: skill.id, characterId, ownerName: character.name, text: skill.name, speed: 1, points: () => [] });
  const replay = () => { setN(0); setRound((r) => r + 1); };

  const length = demo ? demoLength(demo) : 0;
  const left = (cell: number) => `${((cell + 0.5) / length) * 100}%`;
  const { at, step } = demo ? demoState(demo, n) : { at: {} as Record<string, number>, step: null };
  return (
    <>
      <Modal title={skill.name} onClose={playing ? undefined : onClose} className="sheet">
        {demo && (
          <>
            <div className={`demo ${prefersReducedMotion() ? 'calm' : ''}`} key={round} aria-hidden>
              {step?.die && <b className="demo-die" key={`d${n}`}>{step.die}</b>}
              <div className="demo-track">
                {Array.from({ length }, (_, i) => {
                  const zone = step?.zone?.find((z) => i >= z.from && i <= z.to);
                  return <i key={i} className={`demo-cell ${zone?.kind ?? ''}`} />;
                })}
                {step?.zone?.map((z) => z.label && <span key={z.from} className="demo-zone-label" style={{ left: left((z.from + z.to) / 2) }}>{z.label}</span>)}
                {demo.actors.map((a) => (
                  <span key={a.id} className={`demo-horse ${a.side} ${at[a.id] < 0 ? 'out' : ''}`} style={{ left: left(at[a.id] < 0 ? a.at : at[a.id]) }}>
                    {step?.marks?.[a.id] && <em>{step.marks[a.id]}</em>}
                    <HorseArt seat={a.side === 'me' ? 0 : 1} value="" size={96} />
                  </span>
                ))}
                {step?.fx?.map((f, i) => <FxSprite key={`${n}-${i}`} name={f.name} left={left(f.at)} />)}
              </div>
              <p className="demo-legend"><span className="me">Quân của bạn</span><span className="foe">Đối thủ</span></p>
            </div>
            <p className="demo-caption" aria-live="polite">{step?.caption ?? 'Thế cờ trước khi dùng chiêu'}</p>
          </>
        )}
        <p>{skill.description}</p>
        <div className="row wrap demo-actions">
          {demo && <button type="button" className="btn" onClick={replay}>Xem lại</button>}
          <button type="button" className="btn primary" disabled={playing} onClick={cutin}>Xem cảnh tuyệt chiêu</button>
        </div>
      </Modal>
      <CinematicOverlay />
    </>
  );
}
