# Palette PNGs, so each screenshot stays under about 300 KB: python3 quantize.py *.png
import os, sys
from PIL import Image
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGB')
    im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)
    print(f'{os.path.getsize(p) // 1024:5d} KB  {os.path.basename(p)}')
