import { CHARACTERS, ITEMS, SKILLS } from '@ccn/engine';
import { THEME } from './theme';
import { DICE_LABEL, Icon, ItemIcon, Modal, Portrait, PRESET_HELP, PRESET_LABEL } from './ui';

const CATEGORY = { attack: 'Tấn công', defense: 'Phòng thủ', mobility: 'Di chuyển', control: 'Khống chế', utility: 'Tiện ích', special: 'Đặc biệt' } as const;
const RARITY = { common: 'Thường', uncommon: 'Khá', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại' } as const;

export function Guide({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Hướng dẫn" onClose={onClose} wide>
      <h3>Luật chơi</h3>
      {(Object.keys(PRESET_LABEL) as (keyof typeof PRESET_LABEL)[]).flatMap((preset) => ([1, 2] as const).map((dice) => (
        <p key={preset + dice}><b>{PRESET_LABEL[preset]} · {DICE_LABEL[dice]}:</b> {PRESET_HELP[preset][dice]}.</p>
      )))}
      <p className="muted">Chơi offline thì không giới hạn thời gian mỗi lượt.</p>
      <h3>Nhân vật và kỹ năng</h3>
      <p>Mỗi người chọn một nhân vật và có một kỹ năng riêng. Dùng bằng nút kỹ năng ở khung hành động, một lần mỗi lượt, sau đó phải chờ vài lượt mới dùng lại (số lượt chờ hiện trên nút). Kỹ năng "trước khi tung" bấm trước khi tung xúc xắc, kỹ năng "sau khi tung" bấm sau khi có kết quả. Khi dùng, một băng giới thiệu hiện ra, ghi rõ quân nào bị ảnh hưởng và chịu tác động gì; quân có khiên hoặc đang ngủ có huy hiệu trên đầu.</p>
      <ul className="guide-list">
        {Object.values(CHARACTERS).map((c) => <li key={c.id}><Portrait id={c.id} size={40} /><span><b>{c.name} · {SKILLS[c.skill].name}</b><br />{SKILLS[c.skill].description} <span className="muted">Dùng lại sau {SKILLS[c.skill].activation.cooldownTurns} lượt.</span></span></li>)}
      </ul>
      <h3>Vật phẩm</h3>
      <p>Dừng đúng ô có hộp thì nhặt được một vật phẩm (giữ tối đa 6, dùng liên tiếp được nhiều cái trong một lượt nếu đủ năng lượng, tách biệt với kỹ năng). Mỗi đội chỉ có tối đa một hộp trong phần vòng của mình; hộp mới xuất hiện sau một số lượt. Vật phẩm hiếm ít xuất hiện hơn vật phẩm thường. Vật phẩm giữ kín cho đến lúc dùng. Nhật ký góc trái dưới ghi lại mọi lần dùng kỹ năng (✦) và vật phẩm (◆).</p>
      {(Object.keys(CATEGORY) as (keyof typeof CATEGORY)[]).map((cat) => {
        const list = Object.values(ITEMS).filter((i) => i.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat}>
            <h4>{CATEGORY[cat]} <span className="muted">({list.length})</span></h4>
            <ul className="guide-list">
              {list.map((i) => <li key={i.id}><span className="guide-icon"><ItemIcon item={i} /></span><span><b>{i.name}</b> <span className="muted">· {RARITY[i.rarity]}</span><br />{i.description}</span></li>)}
            </ul>
          </section>
        );
      })}
    </Modal>
  );
}
