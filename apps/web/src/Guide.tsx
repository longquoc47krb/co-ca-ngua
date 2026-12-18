import { CHARACTERS, ITEMS, SKILLS } from '@ccn/engine';
import { THEME } from './theme';
import { DICE_LABEL, Icon, Modal, Portrait, PRESET_HELP, PRESET_LABEL } from './ui';

export function Guide({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Hướng dẫn" onClose={onClose} wide>
      <h3>Luật chơi</h3>
      {(Object.keys(PRESET_LABEL) as (keyof typeof PRESET_LABEL)[]).flatMap((preset) => ([1, 2] as const).map((dice) => (
        <p key={preset + dice}><b>{PRESET_LABEL[preset]} · {DICE_LABEL[dice]}:</b> {PRESET_HELP[preset][dice]}.</p>
      )))}
      <p className="muted">Chơi offline thì không giới hạn thời gian mỗi lượt.</p>
      <h3>Nhân vật và kỹ năng</h3>
      <ul className="guide-list">
        {Object.values(CHARACTERS).map((c) => <li key={c.id}><Portrait id={c.id} size={40} /><span><b>{c.name} · {SKILLS[c.skill].name}</b><br />{SKILLS[c.skill].description}</span></li>)}
      </ul>
      <h3>Vật phẩm</h3>
      <p>Dừng đúng ô có hộp thì nhặt được một vật phẩm (giữ tối đa 2, dùng một cái mỗi lượt).</p>
      <ul className="guide-list">
        {Object.values(ITEMS).map((i) => <li key={i.id}><span className="guide-icon"><Icon from={THEME.assets.itemIcons} name={i.presentation.icon} fallback="" /></span><span><b>{i.name}</b><br />{i.description}</span></li>)}
      </ul>
    </Modal>
  );
}
