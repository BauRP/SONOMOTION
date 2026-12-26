"""Stage a public catalog plus independent, store-delivered content directories."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server
import store_packs


def check_base(base):
    for path in base.rglob('*.mvpreset'):
        if server.read_preset(path)['id'].startswith('dlc-'):
            raise ValueError('Paid content in base: ' + path.name)


def prepare(channel, config, source, destination):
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
                folder = source / slug
                target = stage / 'addons' / slug / 'packs' / slug
                target.mkdir(parents=True)
                for path in sorted(folder.glob('*.mvpreset')):
                    pid = path.stem
                    store_packs.validate_id(slug, pid)
                    copy = target / path.name
                    shutil.copyfile(path, copy)
                    if server.read_preset(copy, check_resources=True)['id'] != pid:
                        raise ValueError('Filename and manifest IDs differ')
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
            object_pairs_hook=server.unique_manifest_object), args.source, args.destination)
