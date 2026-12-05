"""tools/styles.src.css (design pixels) -> src/styles.css (rem, 1rem = 16 design px).
Hairlines up to 2px and values written as PX stay in pixels.
   python -I tools/px2rem.py"""
import re
from pathlib import Path

src = Path("tools/styles.src.css").read_text(encoding="utf-8")


def conv(m):
    v = float(m.group(1))
    if v <= 2:
        return m.group(0)
    return f"{v / 16:.4f}".rstrip("0").rstrip(".") + "rem"


out = re.sub(r"(?<![\w.#-])(\d*\.?\d+)px", conv, src).replace("PX", "px")
out = "/* GENERATED from tools/styles.src.css by tools/px2rem.py. Edit the source, then run the script. */\n" + out
Path("src/styles.css").write_text(out, encoding="utf-8")
print("styles.css", len(out) // 1024, "KB")
