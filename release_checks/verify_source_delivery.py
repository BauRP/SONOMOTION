"""Verify a source-only delivery directory without using or distributing an EXE."""
import argparse
import json
import re
from pathlib import Path
import sys
import tempfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import candidate_bundle as candidate

FILES=frozenset({
    'README.md','FFmpeg-GPLv3.txt','ffmpeg-source-evidence.zip',
    'ffmpeg-source-manifest.json','ffmpeg-binary-manifest.json',
})
CHECKSUMS='SHA256SUMS.txt'


def verify_delivery(root):
    root=Path(root)
    if not root.is_dir() or root.is_symlink():
        raise ValueError('Expected source-only delivery directory')
    if {p.name for p in root.iterdir()}!=FILES|{CHECKSUMS}:
        raise ValueError('Unexpected or missing source delivery files')
    for name in FILES|{CHECKSUMS}:
        p=root/name
        if p.is_symlink() or not p.is_file():
            raise ValueError('Invalid delivery entry: '+name)
    if (root/CHECKSUMS).stat().st_size>8192:
        raise ValueError('Oversized delivery checksum list')
    hashes={}
    for line in (root/CHECKSUMS).read_text(encoding='ascii').splitlines():
        m=re.fullmatch(r'([0-9a-f]{64})  ([A-Za-z0-9_.-]+)',line)
        if not m or m[2] not in FILES or m[2] in hashes:
            raise ValueError('Invalid or duplicate delivery checksum')
        hashes[m[2]]=m[1]
    if set(hashes)!=FILES:
        raise ValueError('Incomplete delivery checksum list')
    for name,expected in hashes.items():
        if candidate.sha(root/name)!=expected:
            raise ValueError('Delivery checksum mismatch: '+name)
    sources=candidate.read_pin(root/'ffmpeg-source-manifest.json',candidate.SOURCE_PIN)
    binaries=candidate.read_pin(root/'ffmpeg-binary-manifest.json',candidate.BINARY_PIN)
    # An attacker who rewrites the outer checksum list still cannot
    # substitute the pinned corresponding source or the binary identity.
    if 'ffmpeg.exe' not in binaries:
        raise ValueError('Missing qualified binary identity')
    with tempfile.TemporaryDirectory(prefix='sono-source-verify-') as tmp:
        extracted=Path(tmp)/'source'
        candidate.unpack(root/'ffmpeg-source-evidence.zip',extracted,candidate.SOURCE_PIN)
        if (extracted/candidate.MANIFEST).read_bytes()!=(root/'ffmpeg-source-manifest.json').read_bytes():
            raise ValueError('Source manifest mismatch')
        if any(Path(name).suffix.lower() in {'.exe','.dll','.msi'} for name in sources):
            raise ValueError('Unexpected executable in source evidence')
        candidate.verify_file(root/'FFmpeg-GPLv3.txt',sources['notices/FFmpeg-GPLv3.txt'])
        candidate.verify_file(extracted/'notices/FFmpeg-GPLv3.txt',sources['notices/FFmpeg-GPLv3.txt'])
    return {'source_manifest_sha256':candidate.SOURCE_PIN,
            'binary_manifest_sha256':candidate.BINARY_PIN,
            'ffmpeg_sha256':binaries['ffmpeg.exe']['sha256'],
            'source_only_verified':True,'public_access_verified':False,
            'public_release_cleared':False}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    args=parser.parse_args()
    print(json.dumps(verify_delivery(args.directory),indent=2,sort_keys=True))
