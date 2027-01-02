"""Examine the real staged native codec, all stock images and their contexts."""
from pathlib import Path
import json
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
stage = ROOT/'build/protected'
sys.path.insert(0,str(stage/'runtime'))
from cryptography.exceptions import InvalidTag
import protected_content as codec


def audit():
    assert Path(codec.__file__).suffix in ('.pyd','.so')
    source = ROOT/'Визуализации'
    dest = stage/'private/stock'
    names = {p.name for p in source.glob('*.mvpreset')}
    assert names and names == {p.name for p in dest.glob('*.mvpreset')}
    nonces = set()
    models = set()
    for name in sorted(names):
        with zipfile.ZipFile(source/name) as before, zipfile.ZipFile(dest/name) as after:
            assert after.comment == codec.ART_MAGIC and before.namelist() == after.namelist()
            manifest = after.read('manifest.json')
            assert manifest == before.read('manifest.json')
            pid = json.loads(manifest)['id']
            for member in after.namelist():
                if member == 'manifest.json':
                    continue
                data = after.read(member)
                if member.endswith('.glb'):
                    assert before.read(member).startswith(b'glTF')
                    assert data.startswith(codec.ART_MAGIC)
                    models.add((pid, member))
                nonce = data[len(codec.ART_MAGIC):len(codec.ART_MAGIC)+12]
                assert nonce not in nonces
                nonces.add(nonce)
                assert codec.artwork(data,pid,member) == before.read(member)
                if len(nonces)==1:
                    for raw,identity,asset in [(data,pid+'x',member),(data,pid,member+'x'),
                                               (data[:-1]+bytes([data[-1]^1]),pid,member)]:
                        try:
                            codec.artwork(raw,identity,asset)
                        except InvalidTag:
                            continue
                        raise AssertionError('Invalid artwork accepted')
    assert nonces
    assert {('15-christmas','winter.glb'),('39-santa-beat','santa.glb'),
            ('43-neon-dance','dancer.glb')} <= models
    print(len(names),'stock packs,',len(nonces),'authenticated assets and negative controls PASS')


if __name__ == '__main__':
    audit()
