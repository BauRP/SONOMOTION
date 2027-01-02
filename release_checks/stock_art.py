"""Build-only, private staging for offline artwork. Never alter the source packs."""
import json
import os
from pathlib import Path
import zipfile


def seal_stock(source, dest, key):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    magic = b'SONOART1'
    cipher = AESGCM(key)
    dest.mkdir()
    count = 0
    for path in sorted(source.glob('*.mvpreset')):
        with zipfile.ZipFile(path) as src, zipfile.ZipFile(dest/path.name,'x') as out:
            m = json.loads(src.read('manifest.json'))
            if path.stem != m['id'] or path.stem.startswith('dlc-'):
                raise ValueError('Unexpected stock identity')
            out.comment = magic
            for name in src.namelist():
                data = src.read(name)
                if name != 'manifest.json':
                    if name not in m['assets'] or Path(name).suffix.lower() not in {'.webp','.jpg','.jpeg','.png','.glb'}:
                        raise ValueError('Unexpected stock resource '+name)
                    nonce = os.urandom(12)
                    aad = magic + path.stem.encode() + b'\0' + name.encode()
                    data = magic + nonce + cipher.encrypt(nonce,data,aad)
                    count += 1
                out.writestr(name,data)
    if not count:
        raise ValueError('No stock media')
    return count
