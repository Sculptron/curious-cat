"""Saves the pictures inside the Android project at a lower quality setting, so the
APK stays small enough to send. Run it after `npm run android:sync`, which copies
the originals in again. The website keeps the originals. Needs Pillow.

    python3 scripts/slim-art.py
"""
import io
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent / 'android/app/src/main/assets/public'


def slim(path):
    before = path.stat().st_size
    image = Image.open(path)
    image = image.convert('RGBA' if image.mode in ('RGBA', 'LA', 'P') else 'RGB')
    out = io.BytesIO()
    image.save(out, 'WEBP', quality=60 if path.parts[-2] == 'art' and 'j' not in path.parts else 66, method=6, alpha_quality=85)
    if out.tell() < before * 0.95:
        path.write_bytes(out.getvalue())
    return before, path.stat().st_size


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        sizes = list(pool.map(slim, sorted(HERE.rglob('*.webp')), chunksize=8))
    print(f'{len(sizes)} pictures, {sum(a for a, _ in sizes) / 1e6:.1f} MB to {sum(b for _, b in sizes) / 1e6:.1f} MB')
