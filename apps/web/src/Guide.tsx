import { CHARACTERS, ENERGY, ITEMS, RULE_PRESETS, SKILLS } from '@ccn/engine';
import { THEME } from './theme';
import { restartTour } from './Tour';
import { Art, DICE_LABEL, Icon, ItemIcon, MODE_LABEL, Modal, Portrait, PRESET_HELP, PRESET_LABEL, TeamBadge, TEAM_HELP } from './ui';

const CATEGORY = { attack: 'Tấn công', defense: 'Phòng thủ', mobility: 'Di chuyển', control: 'Khống chế', utility: 'Tiện ích', special: 'Đặc biệt' } as const;
const RARITY = { common: 'Thường', uncommon: 'Khá', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại' } as const;

export function Guide({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Hướng dẫn" onClose={onClose} wide>
      <button type="button" className="btn" onClick={() => { restartTour(); onClose(); }}>Xem lại tour</button>
      <h3>Luật chơi</h3>
      <p><b>Cổ điển và Tốc chiến đi quân giống nhau:</b> ra quân, thêm lượt, đá quân và đứng chung ô đều như nhau. Chỉ khác:</p>
      <ul>
        <li><b>Mở màn:</b> Tốc chiến có sẵn {RULE_PRESETS.nhanh.startPieces} quân của mỗi người ở ô xuất phát; Cổ điển bắt đầu với cả 4 quân trong chuồng.</li>
        <li><b>Leo chuồng:</b> Tốc chiến đi theo số bất kỳ (dư quá bậc 6 thì không đi); Cổ điển phải tung đúng bậc.</li>
        <li><b>Thắng:</b> Tốc chiến kết thúc ngay khi một quân lên bậc chuồng 6, bằng xúc xắc, kỹ năng hay vật phẩm; đấu cá nhân thì những người còn lại xếp theo số quân đã đá, đấu đội thì đội của quân đó thắng. Cổ điển phải đưa đủ quân về chuồng.</li>
        <li>Cả hai không giới hạn thời gian cả trận.</li>
      </ul>
      <p><b>Đồng hồ (chơi online):</b> mỗi quyết định có {RULE_PRESETS.nhanh.turnSeconds} giây, đếm ngược ở góc bàn cờ. Hết giờ thì máy đi thay nước đó; hết giờ 2 lần liền thì máy giữ chỗ cho tới khi bạn thao tác lại. Chơi offline thì không giới hạn.</p>
      {(Object.keys(PRESET_LABEL) as (keyof typeof PRESET_LABEL)[]).flatMap((preset) => ([1, 2] as const).map((dice) => (
        <p key={preset + dice}><b>{PRESET_LABEL[preset]} · {DICE_LABEL[dice]}:</b> {PRESET_HELP[preset][dice]}.</p>
      )))}
      <p><b>Vào chuồng</b> (Cổ điển, Siêu cấp): không cần dừng ở cửa, điểm dư sau cửa leo thẳng lên bậc tương ứng; vượt quá bậc 6 thì không đi được. Đã ở trong chuồng thì mỗi lần leo một bậc và phải tung đúng số của bậc kế tiếp.</p>
      <p><TeamBadge seat={0} /> <TeamBadge seat={1} /> <b>Đồng đội 2v2:</b> {TEAM_HELP} Kỹ năng và vật phẩm bỏ qua đồng đội; bình năng lượng chọn được người nhận.</p>
      <p className="guide-modes">{(['co-dien', 'toc-chien', 'sieu-cap'] as const).map((m) => <span key={m}><Art from={THEME.assets.modeIcons} frame={m.replace('-', '_')} className="choice-art" /> {MODE_LABEL[m]}</span>)}</p>
      <p><b>Siêu cấp:</b> luật Cổ điển thêm vật phẩm và nhân vật với kỹ năng riêng. Cổ điển không có hai thứ này; Tốc chiến bật tắt tùy ý.</p>
      <p><b>Cổng chuồng:</b> mỗi người có một cổng, đầu trận đang khóa. Đưa một quân của mình dừng đúng ô ngay trước cổng thì cổng mở đến hết trận; đi ngang qua không tính. Cổng còn khóa thì không quân nào vào chuồng được.</p>
      <p><b>Ô an toàn:</b> 4 ô góc bàn (có hình khiên mái nhà). Quân của nhiều người cùng đứng được, không ai bị đá ở đó. Kỹ năng và vật phẩm vẫn tác động được; bẫy chỉ đặt được khi ô đang trống, tường chắn thì không đặt được, hộp vật phẩm vẫn có thể xuất hiện.</p>
      <h3>Năng lượng</h3>
      <p>Kỹ năng và vật phẩm đều tốn năng lượng (dùng cho Siêu cấp và Tốc chiến). Mỗi người khởi đầu {ENERGY.start}, trần {ENERGY.max}.</p>
      <ul>
        <li>Đầu mỗi lượt của mình: +{ENERGY.perTurn}.</li>
        <li>Ra quân: +{ENERGY.gain.spawn}. Về đích: +{ENERGY.gain.goal}.</li>
        <li>Đá quân trong cùng một lượt: +{ENERGY.gain.capture.join(', +')} (quân sau cùng mức được giữ nguyên cho các quân tiếp theo).</li>
        <li>Bị đá: +{ENERGY.gain.captured}.</li>
        <li>Lên cấp khi đã đá tổng cộng {ENERGY.levels.captures.join(', ')} quân: mỗi cấp tăng trần thêm {ENERGY.levels.capPerLevel}.</li>
        <li>Dùng vật phẩm tốn: {(Object.keys(RARITY) as (keyof typeof RARITY)[]).map((r) => `${RARITY[r]} ${ENERGY.itemCost[r]}`).join(' · ')}; một số món mạnh hoặc yếu có giá riêng, ghi trong cửa hàng.</li>
      </ul>
      <h3>Nhân vật và kỹ năng</h3>
      <p>Mỗi người chọn một nhân vật và có một kỹ năng riêng. Dùng bằng nút kỹ năng ở khung hành động, một lần mỗi lượt, sau đó phải chờ vài lượt mới dùng lại (số lượt chờ hiện trên nút). Kỹ năng "trước khi tung" bấm trước khi tung xúc xắc, kỹ năng "sau khi tung" bấm sau khi có kết quả. Khi dùng, một băng giới thiệu hiện ra, ghi rõ quân nào bị ảnh hưởng và chịu tác động gì; quân có khiên hoặc đang ngủ có huy hiệu trên đầu.</p>
      <ul className="guide-list">
        {Object.values(CHARACTERS).map((c) => <li key={c.id}><Portrait id={c.id} size={40} /><span><b>{c.name} · {SKILLS[c.skill].name}</b><br />{SKILLS[c.skill].description} <span className="muted">{SKILLS[c.skill].activation.energyCost ? `Tốn ${SKILLS[c.skill].activation.energyCost} năng lượng · ` : ''}Dùng lại sau {SKILLS[c.skill].activation.cooldownTurns} lượt.</span>{SKILLS[c.skill].levels && <ol className="skill-levels">{SKILLS[c.skill].levels!.map((l, i) => <li key={i}><b>Cấp {i + 1}</b> {l.text}</li>)}</ol>}</span></li>)}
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
