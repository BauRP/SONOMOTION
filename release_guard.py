"""Fail packaging on leaked development files, without changing the checkout."""
from pathlib import Path, PurePosixPath
import zipfile

INTERNAL = {'agents.md', 'agents2.md', 'architecture.md', 'progress.md', 'steam_appid.txt',
            '.env', 'rights.json', 'catalog.json', 'sealed.json', 'portable-catalog.json', 'mapping.txt', 'store.key', 'id_rsa', 'id_ed25519'}
PRIVATE = {'.pfx', '.p12', '.key', '.pdb', '.map', '.pyx', '.pxi', '.pyi', '.obj', '.ilk', '.pyo', '.py', '.pyc', '.cs', '.cpp', '.ps1'}


def internal_file(name):
    name = name.lower().rstrip(' .')
    return (name in INTERNAL or name.startswith('.env.') or name in {'.git', '.github'}
            or PurePosixPath(name).suffix in PRIVATE or name.endswith('.pem') and name != 'cacert.pem')


def check_release(root, *, encrypted=False):
    root = Path(root)
    if not root.is_dir() or root.is_symlink():
        raise ValueError('Invalid application root')
    for path in root.rglob('*'):
        name = path.name.lower()
        if (path.is_symlink() or getattr(path, 'is_junction', lambda: False)()
                or internal_file(name)):
            raise ValueError('Private or linked file in application: ' + path.relative_to(root).as_posix())
        if path.is_file() and (name.endswith('.mvpreset') or name == 'store-previews.zip'):
            if encrypted and name.endswith('.mvpreset'):
                from protected_content import MAGIC
                with path.open('rb') as f:
                    if f.read(len(MAGIC)) != MAGIC:
                        raise ValueError('Expected encrypted DLC')
                continue
            try:
                with zipfile.ZipFile(path) as archive:
                    for member in archive.namelist():
                        parts = PurePosixPath(member.replace(chr(92), '/')).parts
                        if any(internal_file(part) for part in parts):
                            raise ValueError('Private file in content archive: ' + path.name)
            except zipfile.BadZipFile as exc:
                raise ValueError('Invalid content archive: ' + path.name) from exc


if __name__ == '__main__':
    import sys
    check_release(Path(sys.argv[1]))
