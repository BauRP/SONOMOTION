"""Offline checks for the three bundled GLB samples. Python 3, no dependencies."""
import json
import math
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parent


def check(ok, message):
    if not ok:
        raise ValueError(message)


def inspect(path, expected):
    raw = path.read_bytes()
    magic, version, length, size, kind = struct.unpack_from('<4sIII4s', raw)
    check((magic, version, length, kind) == (b'glTF', 2, len(raw), b'JSON'), 'GLB header')
    doc = json.loads(raw[20:20 + size])
    length, kind = struct.unpack_from('<I4s', raw, 20 + size)
    data = memoryview(raw)[28 + size:]
    check(kind == b'BIN\0' and len(data) == length, 'binary chunk')

    def rows(index):
        a = doc['accessors'][index]
        view = doc['bufferViews'][a['bufferView']]
        start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
        fmt = struct.Struct('<' + {'SCALAR':'1', 'VEC3':'3', 'VEC4':'4', 'MAT4':'16'}[a['type']]
                            + {5121:'B', 5123:'H', 5126:'f'}[a['componentType']])
        stride = view.get('byteStride', fmt.size)
        return [fmt.unpack_from(data, start + i * stride) for i in range(a['count'])]

    skin, = doc['skins']
    joints = skin['joints']
    check(len(set(joints)) == len(joints) == expected, 'joint count')
    names = [doc['nodes'][j]['name'] for j in joints]
    check(len(rows(skin['inverseBindMatrices'])) == expected, 'bind matrices')
    if expected == 25:
        check('wrist' in names and len([n for n in names if n.endswith('-tip')]) == 5, 'hand')
    vertices = mixed = 0
    for node in doc['nodes']:
        if node.get('skin') != 0:
            continue
        for part in doc['meshes'][node['mesh']]['primitives']:
            a = part['attributes']
            ids, weights = rows(a['JOINTS_0']), rows(a['WEIGHTS_0'])
            check(len(ids) == len(weights) == len(rows(a['POSITION'])), 'vertex count')
            for group, w in zip(ids, weights):
                check(all(0 <= j < expected for j in group), 'joint index')
                check(min(w) >= 0 and abs(sum(w)-1) < .001, 'weights')
                mixed += sum(x > .001 for x in w) > 1
                vertices += 1
    check(mixed > 0, 'no blending')
    tracks = 0
    for clip in doc.get('animations', []):
        for channel in clip['channels']:
            sampler = clip['samplers'][channel['sampler']]
            times, values = rows(sampler['input']), rows(sampler['output'])
            check(len(times) == len(values) and all(x < y for x, y in zip(times, times[1:])), 'keys')
            check(all(math.isfinite(v) for key in values for v in key), 'nonfinite key')
            tracks += 1
    check(tracks == (57 if expected == 19 else 0), 'sample tracks')
    print(path.name, 'joints', expected, 'vertices', vertices, 'blended', mixed, 'tracks', tracks)


if __name__ == '__main__':
    inspect(ROOT / 'Models/CesiumMan/glTF-Binary/CesiumMan.glb', 19)
    for side in ('left', 'right'):
        inspect(ROOT / 'hands' / (side + '.glb'), 25)
