import { useState } from 'react';
import { CHARACTERS, SKILLS } from '@ccn/engine';
import { SkillPreview } from './SkillPreview';
import { Glyph, Icon, Modal, Portrait, SkillIcon } from './ui';

/** Chọn nhân vật; `value` rỗng = ngẫu nhiên. Không có `onConfirm` thì chỉ để xem. */
export function CharacterPicker({ value, allowRandom, onConfirm, onClose }: { value: string; allowRandom?: boolean; onConfirm?: (id: string) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(value || (allowRandom ? '' : Object.keys(CHARACTERS)[0]));
  const character = picked ? CHARACTERS[picked] : null;
  const skill = character ? SKILLS[character.skill] : null;
  const [preview, setPreview] = useState(false);
  return (
    <>
    <Modal title={onConfirm ? 'Chọn nhân vật' : 'Nhân vật'} onClose={onClose} className="sheet">
      <div className="preview char-preview" key={picked || 'random'}>{character ? <Portrait id={character.id} size={180} /> : <span className="random big">?</span>}</div>
      <div className="info-card" aria-live="polite" key={`i-${picked || 'random'}`}>
        <h3>{character?.name ?? 'Ngẫu nhiên'}</h3>
        {skill && <span className="skill-chip"><SkillIcon skill={skill} /> {skill.name}</span>}
        <p>{skill?.description ?? 'Vào trận mới biết mình là ai.'}</p>
        {skill?.levels && <ol className="skill-levels" aria-label="Kỹ năng mạnh lên theo cấp">{skill.levels.map((l, i) => <li key={i}><b>Cấp {i + 1}</b> {l.text}</li>)}</ol>}
        {skill && <small className="skill-cd">{skill.activation.energyCost ? `Tốn ${skill.activation.energyCost} năng lượng · ` : ''}Dùng lại sau {skill.activation.cooldownTurns} lượt</small>}
        {character && <button type="button" className="btn demo-open" onClick={() => setPreview(true)}>Xem tuyệt chiêu</button>}
      </div>
      <div className="char-grid" role="radiogroup" aria-label="Nhân vật">
        {allowRandom && <button type="button" role="radio" aria-checked={!picked} aria-label="Ngẫu nhiên" className="coat" onClick={() => setPicked('')}><span className="random">?</span></button>}
        {Object.values(CHARACTERS).map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={picked === c.id} aria-label={c.name} className="coat" onClick={() => setPicked(c.id)}>
            <Portrait id={c.id} size={72} />
            {picked === c.id && <span className="tick"><Glyph name="check" /></span>}
          </button>
        ))}
      </div>
      {onConfirm && <button className="btn primary big sticky-foot" onClick={() => { onConfirm(picked); onClose(); }}>Chọn ngay</button>}
    </Modal>
    {preview && character && <SkillPreview characterId={character.id} onClose={() => setPreview(false)} />}
    </>
  );
}
