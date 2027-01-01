"""Download the offline animal reference archive and place it into the repo."""
import hashlib
import json
import pathlib
import shutil
import subprocess
import tarfile
import urllib.request

URL = 'https://temp.sh/eoQag/animals.tar.gz'
SHA256 = '5b83a98db0d7745c7673c9b6e571b3a1cc4742c20fd0994e30062d5a365d60e3'
ARCHIVE = pathlib.Path('/tmp/animals.tar.gz')
TARGET = pathlib.Path('references/technical-library/animals')


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    subprocess.run(['curl', '-fsSL', '-m', '600', '-X', 'POST', '-o', str(ARCHIVE), URL], check=True)
    got = sha256_file(ARCHIVE)
    if got != SHA256:
        raise SystemExit(f'archive hash mismatch: {got} != {SHA256}')
    if TARGET.exists():
        shutil.rmtree(TARGET)
    TARGET.mkdir(parents=True)
    with tarfile.open(ARCHIVE, 'r:gz') as tf:
        for m in tf.getmembers():
            p = pathlib.PurePosixPath(m.name)
            if p.is_absolute() or '..' in p.parts:
                raise SystemExit(f'unsafe member: {m.name}')
        tf.extractall(TARGET)
    manifest = json.loads((TARGET / 'manifest.json').read_text(encoding='utf-8'))
    files = manifest['files']
    for item in files:
        f = TARGET / item['path']
        if not f.is_file():
            raise SystemExit(f'missing file: {item["path"]}')
        got = sha256_file(f)
        if got != item['sha256']:
            raise SystemExit(f'hash mismatch for {item["path"]}: {got}')
    print('Verified', len(files), 'manifest files in', TARGET)


if __name__ == '__main__':
    main()
