"""Store grants arrive only over the desktop launcher's private stdin pipe."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import protected_content

SLUG = r'[a-z][a-z0-9_]{0,23}'


def digest(source):
    result = hashlib.sha256()
    for block in iter(lambda: source.read(1024 * 1024), b''):
        result.update(block)
    return result.hexdigest()


def validate_id(slug, pid):
    if not re.fullmatch(SLUG, slug) or len(pid) > 60 or not re.fullmatch(
            'dlc-' + slug + '-[a-z0-9_-]+', pid):
        raise ValueError('Invalid pack or preset ID')


def decode(line):
    snapshot = json.loads(base64.b64decode(line.strip(), validate=True))
    if snapshot['channel'] not in ('Steam', 'Microsoft') or not isinstance(snapshot['packs'], list):
        raise ValueError('Invalid store snapshot')
    seen = set()
    for pack in snapshot['packs']:
        slug = pack['id']
        if (slug in seen or not re.fullmatch(SLUG, slug) or type(pack['owned']) is not bool
                or not isinstance(pack['name'], str) or not pack['name'].strip()
                or not isinstance(pack['files'], dict) or not pack['files']):
            raise ValueError('Invalid pack')
        seen.add(slug)
        if pack.get('keyId'):
            if not re.fullmatch('[0-9a-f]{64}',pack['keyId']):
                raise ValueError('Invalid license ID')
            if pack['owned'] and pack.get('key'):
                secret = base64.b64decode(pack['key'],validate=True)
                if len(secret)!=32 or protected_content.key_id(secret)!=pack['keyId']:
                    raise ValueError('Wrong pack key')
                pack['_secret'] = secret
            else:
                pack.pop('_secret',None)
        pack.pop('key',None)
        for pid, checksum in pack['files'].items():
            validate_id(slug, pid)
            if not re.fullmatch('[0-9a-f]{64}', checksum):
                raise ValueError('Invalid hash')
    return snapshot


def contents(pack, source, pid):
    if pack.get('keyId'):
        return protected_content.Archive(source,pack['_secret'],pid)
    return source


def asset_source(snapshot, source, pid):
    if not pid.startswith('dlc-'):
        return source
    for pack in snapshot['packs']:
        if pack['owned'] and pid in pack['files']:
            return contents(pack,source,pid)
    raise ValueError('No active purchase')


def verified(pack, cache, read, identity):
    root = Path(pack['root'])
    if not root.is_absolute() or root.resolve(strict=True) != root or root.name != pack['id']:
        raise ValueError('Invalid installation path')
    # A store may replace several files in separate operations. Do not present
    # a mixed generation, including a scene removed by a more recent release.
    expected = {pid + '.mvpreset' for pid in pack['files']}
    def members():
        return {p.name for p in root.iterdir() if p.suffix.lower() == '.mvpreset'}
    actual = members()
    if actual - expected:
        raise ValueError('Unexpected preset version')
    if expected - actual:
        raise FileNotFoundError('Incomplete pack update')
    entries = {}
    for pid, checksum in pack['files'].items():
        path = root / (pid + '.mvpreset')
        if path.resolve(strict=True) != path:
            raise ValueError('Invalid file path')
        stamp = identity(path.stat())
        old = cache.get(path)
        if old and old[0] == stamp and old[1]['id'] == pid and old[1]['_revision'] == checksum:
            entries[path] = old
            continue
        with path.open('rb') as source:
            handle = identity(os.fstat(source.fileno()))
            if digest(source) != checksum:
                raise ValueError('Invalid pack hash')
            source.seek(0)
            manifest = read(contents(pack,source,pid), check_resources=True)
            if (manifest['id'] != pid or stamp != identity(path.stat())
                    or handle != identity(os.fstat(source.fileno()))):
                raise ValueError('Invalid pack file')
            manifest['_revision'] = checksum
            entries[path] = stamp, manifest, handle
    if members() != expected or any(identity(p.stat()) != entry[0] for p, entry in entries.items()):
        raise ValueError('Pack changed during verification')
    return entries


def collect(snapshot, cache, read, identity):
    public = {'channel': snapshot['channel'], 'packs': []}
    accepted = {}
    for pack in snapshot['packs']:
        status = 'available'
        if pack['owned']:
            status = 'download'
            if pack.get('root') and pack.get('keyId') and '_secret' not in pack:
                status = 'activation'
            elif pack.get('root'):
                try:
                    entries = verified(pack, cache, read, identity)
                except FileNotFoundError:
                    pass
                except Exception:
                    status = 'invalid'
                else:
                    accepted.update(entries)
                    status = 'installed'
        public['packs'].append(dict(id=pack['id'], name=pack['name'], preview=pack.get('preview') is True, status=status))
    return public, accepted
