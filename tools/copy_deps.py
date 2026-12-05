"""Copy the React toolchain (and its dependency closure) out of another project's node_modules.
Used because this PC has no working npm. Reads the source, never writes to it.
   python -I tools/copy_deps.py "D:/BIG PROJECTS/ecommercyfor-musa/node_modules" node_modules [package ...]
"""
import json, shutil, sys
from pathlib import Path

SRC, DST = Path(sys.argv[1]), Path(sys.argv[2])
ROOTS = sys.argv[3:] or ["react", "react-dom", "vite", "@vitejs/plugin-react", "tailwindcss", "@tailwindcss/vite",
                         "typescript", "@types/react", "@types/react-dom", "@types/node"]

def resolve(name, from_dir):
    d = from_dir
    while True:
        c = d / "node_modules" / name
        if (c / "package.json").exists():
            return c
        if d == SRC.parent or d.parent == d:
            return None
        d = d.parent
        while d.name == "node_modules" or (d.parent.name.startswith("@") is False and d.name.startswith("@")):
            d = d.parent
            if d == SRC.parent or d.parent == d:
                break

seen, queue, missing = {}, [], []
for r in ROOTS:
    p = resolve(r, SRC.parent)
    if p: queue.append(p)
    else: missing.append(r)
while queue:
    pkg = queue.pop()
    if pkg in seen: continue
    meta = json.loads((pkg / "package.json").read_text(encoding="utf-8"))
    seen[pkg] = meta.get("version")
    for kind in ("dependencies", "optionalDependencies"):
        for dep in (meta.get(kind) or {}):
            p = resolve(dep, pkg)
            if p: queue.append(p)
            elif kind == "dependencies": missing.append(f"{dep} (needed by {meta.get('name')})")

total = 0
for pkg in sorted(seen):
    rel = pkg.relative_to(SRC)
    out = DST / rel
    if out.exists(): continue
    shutil.copytree(pkg, out, ignore=shutil.ignore_patterns("node_modules"))
    total += sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
print(len(seen), "packages,", total // 2**20, "MB copied")
for r in ROOTS:
    p = resolve(r, SRC.parent)
    print(f"  {r} {seen.get(p)}")
if missing: print("MISSING:", *missing, sep="\n  ")
