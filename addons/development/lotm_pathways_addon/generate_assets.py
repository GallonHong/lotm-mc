# -*- coding: utf-8 -*-
"""生成 LOTM Pathways 自绘贴图（技能条按钮、非凡秘典物品图标）。

运行：python generate_assets.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

ADDON = os.path.dirname(os.path.abspath(__file__))
RP = os.path.join(ADDON, "lotm_pathways_rp")

VIOLET_DEEP = (44, 18, 66, 235)
VIOLET = (86, 44, 132, 255)
GOLD = (226, 190, 110, 255)
GOLD_DIM = (168, 138, 74, 255)
PALE = (244, 236, 214, 255)
INK = (24, 10, 34, 255)


def _load_font(size):
    try:
        return ImageFont.truetype("arialbd.ttf", size)
    except Exception:
        try:
            return ImageFont.load_default(size=size)
        except Exception:
            return ImageFont.load_default()


def skill_slot(path, key_digit=None):
    """技能键圆环底图；key_digit 在右下角烙上 PC 键盘热键数字。"""
    size = 64
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 半透明暗底盘 + 金边圆环；中心留给技能图标（UI 叠加绘制）
    d.ellipse([2, 2, 62, 62], fill=INK[:3] + (185,), outline=GOLD_DIM, width=3)
    d.ellipse([6, 6, 58, 58], outline=VIOLET, width=2)
    d.arc([2, 2, 62, 62], start=200, end=330, fill=GOLD, width=3)
    d.arc([2, 2, 62, 62], start=20, end=140, fill=GOLD, width=2)

    # 四向刻度，呼应占卜罗盘
    for (x1, y1, x2, y2) in [
        (32, 0, 32, 5), (32, 59, 32, 64),
        (0, 32, 5, 32), (59, 32, 64, 32),
    ]:
        d.line([(x1, y1), (x2, y2)], fill=GOLD, width=2)

    # 右下角键位数字：暗色圆片衬底 + 金色数字，保证可读
    if key_digit:
        d.ellipse([40, 38, 62, 60], fill=INK[:3] + (230,), outline=GOLD, width=2)
        font = _load_font(20)
        bbox = d.textbbox((0, 0), key_digit, font=font)
        w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text((51 - w / 2 - bbox[0], 49 - h / 2 - bbox[1]), key_digit, font=font, fill=GOLD)

    img.save(path)


def skill_primary(path):
    """主技能：紫色弹体 + 金色轨迹（空气子弹/投射意象）"""
    size = 64
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 速度线
    for y in (22, 32, 42):
        d.line([(6, y), (26, y)], fill=GOLD_DIM, width=2)
    # 弹体
    d.ellipse([26, 18, 52, 46], fill=VIOLET, outline=GOLD, width=2)
    d.ellipse([33, 24, 45, 40], fill=PALE)
    d.ellipse([36, 27, 42, 37], fill=INK)
    d.point([(38, 30)], fill=PALE)
    img.save(path)


def skill_secondary(path):
    """副技能：金色双箭头向上（跳跃/位移意象）"""
    size = 64
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for base in (30, 16):
        d.polygon([(32, base - 10), (44, base + 2), (37, base + 2), (37, base + 8),
                   (27, base + 8), (27, base + 2), (20, base + 2)], fill=GOLD)
    d.rectangle([24, 46, 40, 50], fill=GOLD_DIM)
    img.save(path)


def codex_icon(path):
    size = 64
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 书体
    d.rounded_rectangle([10, 7, 54, 57], radius=3, fill=VIOLET_DEEP, outline=GOLD_DIM, width=2)
    # 书脊
    d.rounded_rectangle([10, 7, 18, 57], radius=3, fill=VIOLET)
    d.line([(18, 8), (18, 56)], fill=GOLD_DIM, width=1)
    # 页口
    d.rectangle([50, 11, 53, 53], fill=PALE)
    for y in range(12, 53, 3):
        d.point([(51, y), (52, y)], fill=GOLD_DIM)

    # 封面徽记：眼
    d.ellipse([24, 22, 46, 44], outline=GOLD, width=2)
    d.polygon([(26, 33), (31, 28), (35, 27), (39, 28), (44, 33),
               (39, 38), (35, 39), (31, 38)], fill=PALE)
    d.ellipse([31, 29, 39, 37], fill=VIOLET_DEEP)
    d.ellipse([33, 31, 37, 35], fill=INK)

    # 底部横饰
    d.rectangle([23, 47, 47, 48], fill=GOLD_DIM)
    d.point([(35, 50)], fill=GOLD)

    img.save(path)


def main():
    ui_dir = os.path.join(RP, "textures", "ui")
    items_dir = os.path.join(RP, "textures", "items")
    os.makedirs(ui_dir, exist_ok=True)
    os.makedirs(items_dir, exist_ok=True)

    slot8 = os.path.join(ui_dir, "lotm_skill_slot_8.png")
    slot9 = os.path.join(ui_dir, "lotm_skill_slot_9.png")
    primary = os.path.join(ui_dir, "lotm_skill_primary.png")
    secondary = os.path.join(ui_dir, "lotm_skill_secondary.png")
    codex = os.path.join(items_dir, "codex.png")
    skill_slot(slot8, "8")
    skill_slot(slot9, "9")
    skill_primary(primary)
    skill_secondary(secondary)
    codex_icon(codex)

    for p in (slot8, slot9, primary, secondary, codex):
        with Image.open(p) as im:
            print(f"{os.path.relpath(p, ADDON)}  {im.size} {im.mode}")


if __name__ == "__main__":
    main()
