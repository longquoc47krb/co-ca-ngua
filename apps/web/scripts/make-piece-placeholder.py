"""Placeholder quân ngựa từ ảnh nguồn của Codex, dùng cho tới khi có asset piece.horse.base.

Chỉ đọc assets/source/horse.png; ghi vào apps/web/public/placeholder/ (không đụng assets/** hay manifest).
Đúng khuôn contract: main 512x512 với vùng tô màu xám sáng, tint_mask trắng = vùng tô, neo đế [0.5, 0.875].
Chạy ở gốc repo: python apps/web/scripts/make-piece-placeholder.py
"""
import colorsys
from pathlib import Path

from PIL import Image, ImageFilter

SIZE = 512
SCALE = 0.39
BASE_CENTER = (620, 1140)  # tâm đế trong ảnh nguồn
ANCHOR = (256, 448)

out = Path("apps/web/public/placeholder")
out.mkdir(parents=True, exist_ok=True)

src = Image.open("assets/source/horse.png").convert("RGBA")
# co viền alpha 2px để bỏ các điểm màu lẫn ở mép ảnh tách nền
src.putalpha(src.getchannel("A").filter(ImageFilter.MinFilter(5)))
w, h = round(src.width * SCALE), round(src.height * SCALE)
small = src.resize((w, h), Image.LANCZOS)
main = Image.new("RGBA", (SIZE, SIZE))
main.paste(small, (round(ANCHOR[0] - BASE_CENTER[0] * SCALE), round(ANCHOR[1] - BASE_CENTER[1] * SCALE)))
mask = Image.new("RGBA", (SIZE, SIZE))

pm, pk = main.load(), mask.load()
for y in range(SIZE):
    for x in range(SIZE):
        r, g, b, a = pm[x, y]
        if a == 0:
            continue
        hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if not 0.55 <= hue <= 0.75:  # khăn và đế màu xanh
            continue
        k = min(1.0, max(0.0, (sat - 0.3) / 0.3))
        if k == 0:
            continue
        gray = min(255, val * 255 * 0.95 + min(r, g) * 0.5 + 25)
        pm[x, y] = (*(round(c + (gray - c) * k) for c in (r, g, b)), a)
        pk[x, y] = (255, 255, 255, round(255 * k))

main.save(out / "piece.main.webp", quality=92, method=6)
mask.save(out / "piece.mask.png", optimize=True)
print({f.name: f.stat().st_size for f in out.iterdir()})
