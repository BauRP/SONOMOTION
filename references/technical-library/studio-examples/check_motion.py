"""Run the pinned Motion-Matching reference functions without raylib or game data."""
from pathlib import Path
import subprocess
import tempfile
import hashlib

base = Path(__file__).resolve().parent
src = base / "upstream/motion"
for line in (base / "SHA256SUMS").read_text().splitlines():
    digest, name = line.split("  ", 1)
    if hashlib.sha256((base / name).read_bytes()).hexdigest() != digest:
        raise ValueError(name)

controller = (src / "controller.cpp").read_text()
def extract(fn):
    start = controller.index("void " + fn + "(")
    return controller[start:controller.index("\n}", start) + 2]

with tempfile.TemporaryDirectory() as folder:
    path = Path(folder)
    (path / "reference.h").write_text("\n".join(map(extract, ["contact_reset", "contact_update", "ik_two_bone"])))
    binary = path / "study"
    subprocess.run(["g++", "-std=c++17", "-I", src, "-I", path,
                    base / "probe.cpp", "-o", binary], check=True)
    subprocess.run([binary], check=True)
