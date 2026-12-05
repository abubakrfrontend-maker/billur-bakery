"""Turn the raw generated images in generated/raw/ into the files the app loads from public/img/.
   python -I tools/process_images.py

Put the raw files (png, jpg or webp) into generated/raw/ with these names:
  hero-1, hero-2, hero-3       -> public/img/hero-N.webp      1104x636  (banner 368x212 at 3x)
  promo-1, promo-2, promo-3    -> public/img/promo-N.webp      640x285  (strip 213x95 at 3x)
  <product id> (e.g. patir)    -> public/img/p/<id>.webp      1200x900  + <id>-s.webp 480x360
  g1 ... g7 (2x2 grids)        -> four products each, see GRIDS below
Images are cropped around the centre and never enlarged."""
from pathlib import Path
from PIL import Image

RAW, OUT = Path("generated/raw"), Path("public/img")
GRIDS = {  # top-left, top-right, bottom-left, bottom-right
    "g1": ["patir", "tandir", "baget", "donli"],
    "g2": ["kruassan", "shok-kruassan", "sinnabon", "mayizli"],
    "g3": ["vatrushka", "ponchik", "somsa", "pirog"],
    "g4": ["xachapuri", "pirojki", "medovik", "napoleon"],
    "g5": ["shok-tort", "red-velvet", "chizkeyk", "ekler"],
    "g6": ["makaron", "tiramisu", "maffin", "kukis"],
    "g7": ["pechenye", "kapuchino", "choy", "limonad"],
}
PRODUCTS = [p for g in GRIDS.values() for p in g]
# Optional pre-crop (x0, y0, x1, y1 as fractions of the raw image) when the subject is not where the layout needs it.
CROPS = {
    "hero-3": (0.215, 0.235, 1.0, 0.915),  # the box of pastries moves to the right half; the bag stays under the headline
}


def fit(im: Image.Image, w: int, h: int) -> Image.Image:
    """Centre-crop to the w:h ratio, then scale down to w x h (never up)."""
    r = w / h
    if im.width / im.height > r:
        nw = round(im.height * r); x = (im.width - nw) // 2; im = im.crop((x, 0, x + nw, im.height))
    else:
        nh = round(im.width / r); y = (im.height - nh) // 2; im = im.crop((0, y, im.width, y + nh))
    if im.width > w:
        im = im.resize((w, h), Image.LANCZOS)
    return im


def save(im: Image.Image, path: Path, q=84):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.convert("RGB").save(path, "WEBP", quality=q, method=6)
    return f"{path.as_posix()} {im.width}x{im.height} {path.stat().st_size // 1024} KB"


def product(im: Image.Image, pid: str):
    print("  ", save(fit(im, 1200, 900), OUT / "p" / f"{pid}.webp"))
    print("  ", save(fit(im, 480, 360), OUT / "p" / f"{pid}-s.webp", 82))


done = set()
for f in sorted(RAW.glob("*")) if RAW.exists() else []:
    if f.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
        continue
    name, im = f.stem.lower(), Image.open(f)
    print(f.name, f"{im.width}x{im.height}")
    if name in CROPS:
        x0, y0, x1, y1 = CROPS[name]
        im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
    if name.startswith("hero-"):
        print("  ", save(fit(im, 1104, 636), OUT / f"{name}.webp"))
    elif name.startswith("promo-"):
        print("  ", save(fit(im, 640, 285), OUT / f"{name}.webp"))
    elif name in GRIDS:
        w, h = im.width // 2, im.height // 2
        for i, pid in enumerate(GRIDS[name]):
            x, y = (i % 2) * w, (i // 2) * h
            product(im.crop((x, y, x + w, y + h)), pid); done.add(pid)
    elif name in PRODUCTS:
        product(im, name); done.add(name)
    else:
        print("   skipped: unknown name"); continue
    done.add(name)

have = {p.stem for p in (OUT / "p").glob("*.webp")} if (OUT / "p").exists() else set()
missing = [n for n in ["hero-1", "hero-2", "hero-3", "promo-1", "promo-2", "promo-3"] if not (OUT / f"{n}.webp").exists()]
missing += [p for p in PRODUCTS if p not in have]
print("\nMissing:", ", ".join(missing) if missing else "nothing, all images are in place")
