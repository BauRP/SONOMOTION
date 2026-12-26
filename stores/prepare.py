"""Stage a public catalog plus independent, store-delivered content directories."""
import argparse
import base64
import os
from urllib.parse import urlsplit
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
import time
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server
import store_packs
import protected_content
from release_guard import check_release


def check_base(base):
    for path in base.rglob('*.mvpreset'):
        if server.read_preset(path)['id'].startswith('dlc-'):
            raise ValueError('Paid content in base: ' + path.name)


def prepare(channel, config, source, destination, *, production=False):
    if channel not in ('Steam', 'Microsoft'):
        raise ValueError('Unknown channel')
    if destination.exists():
        raise FileExistsError(destination)
    steam = channel == 'Steam'
    seen = set()

    def unique(value, pattern):
        if not isinstance(value, str) or not re.fullmatch(pattern, value) or value.lower() in seen:
            raise ValueError('Invalid or duplicate identifier')
        seen.add(value.lower())
        return value

    def app_id(value):
        number = unique(value, '[1-9][0-9]{0,9}')
        if int(number) >= 2**32:
            raise ValueError('Steam AppID out of range')
        return number

    def family(value):
        return unique(value, '[a-zA-Z0-9.-]{3,50}_[a-zA-Z0-9]{13}')

    app = app_id(config['app']) if steam else family(config['app'])
    catalog = dict(channel=channel, app=app, packs=[])
    service = config.get('licenseService')
    rights = {}
    if config['packs'] and (production or service):
        endpoint = urlsplit(service or '')
        if (endpoint.scheme != 'https' or not endpoint.hostname or endpoint.username is not None
                or endpoint.query or endpoint.fragment or endpoint.path not in ('','/')):
            raise ValueError('A trusted HTTPS licenseService origin is required for paid packs')
        generation = config.get('releaseNumber', time.time_ns()//1_000_000)
        if type(generation) is not int or not 0 < generation < 2**63:
            raise ValueError('Expected a positive release number')
        catalog['releaseNumber'] = generation
        catalog['licenseService'] = service.rstrip('/')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        stage = Path(tmp) / 'output'
        stage.mkdir()
        with zipfile.ZipFile(stage / 'store-previews.zip', 'w') as videos:
            for item in config['packs']:
                slug = unique(item['id'], store_packs.SLUG)
                name = item['name'].strip()
                if not name or len(name) > 100:
                    raise ValueError('Invalid name')
                product = app_id(item['product']) if steam else unique(item['product'], '[0-9A-Z]{12}')
                entry = dict(id=slug, name=name, product=product, files={})
                if not steam:
                    entry['family'] = family(item['family'])
                if service:
                    key = os.urandom(32)
                    entry['keyId'] = protected_content.key_id(key)
                    rights[entry['keyId']] = dict(channel=channel,app=app,product=product,
                        key=base64.b64encode(key).decode('ascii'))
                folder = source / slug
                target = stage / 'addons' / slug / 'packs' / slug
                target.mkdir(parents=True)
                check_release(folder)
                for path in sorted(folder.glob('*.mvpreset')):
                    pid = path.stem
                    store_packs.validate_id(slug, pid)
                    copy = target / path.name
                    if server.read_preset(path, check_resources=True)['id'] != pid:
                        raise ValueError('Filename and manifest IDs differ')
                    if service:
                        with path.open('rb') as plain, copy.open('xb') as out:
                            protected_content.encrypt(plain, out, key, pid)
                    else:
                        shutil.copyfile(path, copy)
                    with copy.open('rb') as f:
                        entry['files'][pid] = store_packs.digest(f)
                if not entry['files']:
                    raise ValueError('Empty pack')
                preview = folder / 'preview.mp4'
                if preview.exists():
                    with preview.open('rb') as f:
                        if preview.stat().st_size > server.MAX_ASSET or f.read(8)[4:] != b'ftyp':
                            raise ValueError('Invalid MP4 preview')
                    videos.write(preview, slug + '.mp4')
                    entry['preview'] = True
                catalog['packs'].append(entry)
        contents = json.dumps(catalog, ensure_ascii=False, indent=2)
        if len(contents.encode()) > 512 * 1024:
            raise ValueError('Catalog too large')
        (stage / 'catalog.json').write_text(contents, encoding='utf-8')
        if rights:
            private = stage/'private'
            private.mkdir(mode=0o700)
            with os.fdopen(os.open(private/'rights.json',os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'w') as out:
                json.dump(rights,out)
        stage.rename(destination)
    return catalog


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('channel', choices=['Steam', 'Microsoft'])
    cli.add_argument('config', type=Path)
    cli.add_argument('source', type=Path)
    cli.add_argument('destination', type=Path)
    cli.add_argument('--base', type=Path)
    args = cli.parse_args()
    if args.base:
        for path in (args.destination, args.source, args.config):
            if path.resolve().is_relative_to(args.base.resolve()):
                cli.error('Keep staging, sources and config outside the base')
        check_base(args.base)
    prepare(args.channel, json.loads(args.config.read_text(encoding='utf-8-sig'),
            object_pairs_hook=server.unique_manifest_object), args.source, args.destination, production=True)
