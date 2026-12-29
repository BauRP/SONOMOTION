"""Report changing local rotation channels in the bundled CMU and ACCAD BVHs."""
from pathlib import Path
from math import isfinite

root = Path(__file__).resolve().parents[2] / "human-animation"


def measure(path, names):
    header, motion = path.read_text().split("\nMOTION\n")
    columns = {}
    width = 0
    for line in header.splitlines():
        fields = line.split()
        if not fields:
            continue
        if fields[0] in ("ROOT", "JOINT"):
            joint = fields[1]
        elif fields[0] == "CHANNELS":
            labels = fields[2:]
            if len(labels) != int(fields[1]):
                raise ValueError(path)
            columns[joint] = [width+i for i, s in enumerate(labels) if s.endswith("rotation")]
            width += len(labels)
    frames, time, data = motion.strip().split("\n", 2)
    samples = [list(map(float, line.split())) for line in data.splitlines() if line.strip()]
    if len(samples) != int(frames.split()[1]) or not all(
            len(row) == width and all(map(isfinite, row)) for row in samples):
        raise ValueError(path)
    flags = []
    for name in names:
        indices = columns[name]
        if len(indices) != 3:
            raise ValueError(name)
        flags.append(any(abs(row[i] - samples[0][i]) > 1e-6
                         for row in samples for i in indices))
    print(path.name, len(samples), ''.join('+' if flag else '-' for flag in flags))
    return len(samples)


if __name__ == '__main__':
    print("Frames and local changes: shoulder, upper arm, forearm, hand (L then R)")
    total = 0
    for folder, sides, bones in [('cmu', ('Left', 'Right'), ('Shoulder','Arm','ForeArm','Hand')),
                                 ('accad', ('l','r'), ('shoulderjoint','humerus','radius','hand'))]:
        names = [s+b for s in sides for b in bones]
        paths = sorted((root / folder).glob('*.bvh'))
        if not paths:
            raise FileNotFoundError(folder)
        total += sum(measure(path, names) for path in paths)
    print('Total frames:', total)
