"""Fail packaging on leaked development files, without changing the checkout."""
from pathlib import Path

INTERNAL = {'agents.md', 'agents2.md', 'architecture.md', 'progress.md', 'steam_appid.txt',
            '.env', 'catalog.json', 'store.key', 'id_rsa', 'id_ed25519'}
PRIVATE = {'.pfx', '.p12', '.key', '.pdb', '.map', '.py', '.pyc', '.cs', '.cpp', '.ps1'}


def check_release(root):
    root = Path(root)
    if not root.is_dir() or root.is_symlink():
        raise ValueError('Invalid application root')
    for path in root.rglob('*'):
        name = path.name.lower()
        if (path.is_symlink() or getattr(path, 'is_junction', lambda: False)()
                or name in INTERNAL or name.startswith('.env.') or name in {'.git', '.github'}
                or path.suffix.lower() in PRIVATE or name.endswith('.pem') and name != 'cacert.pem'):
            raise ValueError('Private or linked file in application: ' + path.relative_to(root).as_posix())


if __name__ == '__main__':
    import sys
    check_release(Path(sys.argv[1]))
