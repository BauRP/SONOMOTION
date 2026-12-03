"""Generate the PNG UI icon and multi-resolution Windows icon from the owner's artwork.

Pillow is build-time only. Source-mode HTTP has a WebP fallback; packaged
applications always ship the actual PNG. No artwork is redrawn or recolored.
"""
from pathlib import Path
import hashlib
from PIL import Image

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'web' / 'sonomotion-source.webp'
PNG = ROOT / 'web' / 'sonomotion.png'
ICO = ROOT / 'desktop' / 'sonomotion.ico'
SOURCE_SHA256 = '52263817f681e6af4ea141adb65a02befd713438e211ac9fc174c4e1e6c4a0e6'
SIZES = (16, 24, 32, 48, 64, 128, 256)


def generate():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SOURCE_SHA256:
        raise ValueError('SONOMOTION brand source does not match the approved artwork')
    with Image.open(SOURCE) as original:
        if original.format != 'WEBP' or original.size != (1024, 1024):
            raise ValueError('Unexpected SONOMOTION artwork format or dimensions')
        image = original.convert('RGBA')
        image.save(PNG, format='PNG')
        image.save(ICO, format='ICO', sizes=[(n, n) for n in SIZES])
    with Image.open(PNG) as result:
        assert result.size == image.size and result.convert('RGBA').tobytes() == image.tobytes()
    print('SONOMOTION PNG 1024x1024 and ICO 16/24/32/48/64/128/256 generated')


if __name__ == '__main__':
    generate()
