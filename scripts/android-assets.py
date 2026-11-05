#!/usr/bin/env python3
"""Gera ícones e telas de abertura do app Android a partir da marca EstanteGil.

Uso: python3 scripts/android-assets.py apps/web/public/brand/estantegil.png apps/web/android/app/src/main/res
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

# Recorte do símbolo (o "G" em forma de estante) dentro da marca de 1254 px.
SYMBOL_BOX = (278, 199, 978, 899)
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def flatten(image: Image.Image, color=(255, 255, 255)) -> Image.Image:
    base = Image.new("RGBA", image.size, color + (255,))
    base.alpha_composite(image)
    return base


def place(symbol: Image.Image, size: int, scale: float, background=(255, 255, 255, 255)) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), background)
    inner = max(1, round(size * scale))
    resized = symbol.resize((inner, inner), Image.LANCZOS)
    offset = (size - inner) // 2
    canvas.alpha_composite(resized, (offset, offset))
    return canvas


def main(source: str, res_dir: str) -> None:
    res = Path(res_dir)
    brand = Image.open(source).convert("RGBA")
    symbol = brand.crop(SYMBOL_BOX)

    for name, factor in DENSITIES.items():
        folder = res / f"mipmap-{name}"
        legacy = round(48 * factor)
        square = place(symbol, legacy, 0.78)
        square.convert("RGB").save(folder / "ic_launcher.png")
        mask = Image.new("L", (legacy, legacy), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, legacy - 1, legacy - 1), fill=255)
        round_icon = Image.new("RGBA", (legacy, legacy), (0, 0, 0, 0))
        round_icon.paste(place(symbol, legacy, 0.68), (0, 0), mask)
        round_icon.save(folder / "ic_launcher_round.png")
        # Ícone adaptativo: 108 dp com área segura de 66 dp no centro.
        foreground = place(symbol, round(108 * factor), 0.56, background=(0, 0, 0, 0))
        foreground.save(folder / "ic_launcher_foreground.png")

    logo = flatten(brand)
    for splash in sorted(res.glob("drawable*/splash.png")):
        width, height = Image.open(splash).size
        canvas = Image.new("RGB", (width, height), (255, 255, 255))
        side = round(min(width, height) * 0.55)
        resized = logo.resize((side, side), Image.LANCZOS).convert("RGB")
        canvas.paste(resized, ((width - side) // 2, (height - side) // 2))
        canvas.save(splash)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
