"""Prepare both paid catalogs from one snapshot, or leave no release directory."""
import argparse
import json
import re
from pathlib import Path
import shutil
import tempfile
import time

if __package__:
    from .prepare import prepare, check_base, server, store_packs
else:
    from prepare import prepare, check_base, server, store_packs


def prepare_pair(steam, microsoft, source, destination):
    if destination.exists():
        raise FileExistsError(destination)
    source = source.resolve(strict=True)
    if destination.resolve().is_relative_to(source):
        raise ValueError('Keep output outside the source tree')

    def inventory(config):
        packs = {}
        for item in config['packs']:
            slug = item['id']
            if not re.fullmatch(store_packs.SLUG, slug) or slug in packs:
                raise ValueError('Invalid or duplicate pack')
            packs[slug] = item['name'].strip()
        return packs

    names = inventory(steam)
    if not names or names != inventory(microsoft):
        raise ValueError('Different or empty paid pack lists')
    number = steam.get('releaseNumber', microsoft.get('releaseNumber', time.time_ns() // 1000000))
    if microsoft.get('releaseNumber', number) != number:
        raise ValueError('Different release numbers')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        snapshot = Path(tmp) / 'source'
        output = Path(tmp) / 'release'
        for slug in names:
            folder = source / slug
            if folder.resolve().parent != source or folder.is_symlink():
                raise ValueError('Invalid pack folder')
            target = snapshot / slug
            target.mkdir(parents=True)
            for file in folder.iterdir():
                if file.is_symlink() or not file.is_file():
                    raise ValueError('Expected regular pack files')
                if file.suffix == '.mvpreset' or file.name == 'preview.mp4':
                    shutil.copyfile(file, target / file.name)
        for channel, config in [('Steam', steam), ('Microsoft', microsoft)]:
            prepare(channel, dict(config, releaseNumber=number), snapshot,
                    output / channel, production=True)
        output.rename(destination)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('steam', 'microsoft', 'source', 'destination'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--base', type=Path, required=True)
    args = parser.parse_args()
    if any(path.resolve().is_relative_to(args.base.resolve())
           for path in [args.source, args.destination, args.steam, args.microsoft]):
        parser.error('Keep source, output and configs outside the base')
    if not args.base.is_dir():
        parser.error('Missing base directory')
    check_base(args.base)

    def read(path):
        return json.loads(path.read_text(encoding='utf-8-sig'),
                          object_pairs_hook=server.unique_manifest_object)

    prepare_pair(read(args.steam), read(args.microsoft), args.source, args.destination)
