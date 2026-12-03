"""Exercise source-only delivery with small synthetic pinned manifests."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch
import zipfile

sys.path.insert(0,str(Path(__file__).resolve().parent))
import verify_source_delivery as verify
c=verify.candidate

def entry(raw):
    return {'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}

def seal(root):
    (root/verify.CHECKSUMS).write_text(''.join(
        c.sha(root/name)+'  '+name+'\n' for name in sorted(verify.FILES)),encoding='ascii')

def rejects(fn):
    try: fn()
    except (ValueError,KeyError,OSError): return
    raise AssertionError('Invalid source delivery accepted')

with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    files={'notices/FFmpeg-GPLv3.txt':b'fixture GPL','sources/source.tar.gz':b'source fixture'}
    source=json.dumps({name:entry(raw) for name,raw in files.items()},sort_keys=True).encode()
    binary=json.dumps({'ffmpeg.exe':entry(b'binary identity')},sort_keys=True).encode()
    sp=entry(source)['sha256'];bp=entry(binary)['sha256']
    (root/'ffmpeg-source-manifest.json').write_bytes(source)
    (root/'ffmpeg-binary-manifest.json').write_bytes(binary)
    (root/'FFmpeg-GPLv3.txt').write_bytes(files['notices/FFmpeg-GPLv3.txt'])
    (root/'README.md').write_text('fixture instructions')
    archive=root/'ffmpeg-source-evidence.zip'
    with zipfile.ZipFile(archive,'w') as z:
        for name,raw in files.items(): z.writestr(name,raw)
        z.writestr(c.MANIFEST,source)
    seal(root)
    with patch.multiple(c,SOURCE_PIN=sp,BINARY_PIN=bp):
        result=verify.verify_delivery(root)
        assert result['source_only_verified'] and not result['public_access_verified'] and not result['public_release_cleared']
        (root/'ffmpeg.exe').write_bytes(b'not allowed')
        rejects(lambda:verify.verify_delivery(root));(root/'ffmpeg.exe').unlink()
        saved=(root/'FFmpeg-GPLv3.txt').read_bytes()
        (root/'FFmpeg-GPLv3.txt').write_bytes(b'wrong license');seal(root)
        rejects(lambda:verify.verify_delivery(root))
        (root/'FFmpeg-GPLv3.txt').write_bytes(saved);seal(root)
        (root/'ffmpeg-binary-manifest.json').write_bytes(b'{}');seal(root)
        rejects(lambda:verify.verify_delivery(root))
        (root/'ffmpeg-binary-manifest.json').write_bytes(binary);seal(root)
        original=archive.read_bytes()
        with zipfile.ZipFile(archive,'a') as z:z.writestr('extra.exe',b'not allowed')
        seal(root);rejects(lambda:verify.verify_delivery(root))
        archive.write_bytes(original);seal(root)
        (root/verify.CHECKSUMS).write_text((root/verify.CHECKSUMS).read_text()+'0'*64+'  README.md\n')
        rejects(lambda:verify.verify_delivery(root))
        seal(root);assert verify.verify_delivery(root)['source_only_verified']
print('Source delivery: valid pair, extra executable, changed license, binary manifest, extra ZIP entry, duplicate hash: PASS')
