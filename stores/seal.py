"""Sign an embedded catalog of DLC and executable content. Build machine only."""
import argparse
import base64
import getpass
import hashlib
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release_guard import check_release


def fingerprint(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


def inventory(root, channel):
    check_release(root)
    paths = {'SONOMOTION-engine.exe', '_internal/web/index.html', '_internal/web/app.js',
             '_internal/web/engine.js', '_internal/web/style.css', '_internal/ffmpeg.exe'}
    if channel == 'Steam':
        paths.update(('SonoSteam.dll', 'steam_api64.dll'))
    elif channel not in ('Microsoft','Portable'):
        raise ValueError('Unsupported channel')
    for path in (root/'_internal').rglob('*'):
        if path.suffix.lower() in {'.js', '.html', '.css', '.pyd', '.dll', '.zip', '.wasm', '.mvpreset', '.json', '.ttf', '.exe', '.png'}:
            paths.add(path.relative_to(root).as_posix())
    for path in root.rglob('*.dll'):
        if channel=='Microsoft' and path.name in {'SonoSteam.dll','steam_api64.dll'}:
            continue
        paths.add(path.relative_to(root).as_posix())
    return {name: fingerprint(root/name) for name in sorted(paths)}


def check_addons(folder, catalog):
    for pack in catalog['packs']:
        root = folder/pack['id']/'packs'/pack['id']
        check_release(root, encrypted=bool(pack.get("keyId")))
        actual = {p.stem: fingerprint(p) for p in root.glob('*.mvpreset')}
        if not actual or actual != pack['files']:
            raise ValueError('Content changed after preparation: ' + pack['id'])


def encode(data):
    return base64.b64encode(data).decode('ascii')


def seal(stage, key):
    from cryptography.hazmat.primitives.asymmetric import rsa, padding
    from cryptography.hazmat.primitives import hashes
    if not isinstance(key, rsa.RSAPrivateKey) or key.key_size < 3072:
        raise ValueError('Expected RSA signing key of at least 3072 bits')
    work = stage/'private'
    catalog = json.loads((work/'catalog.json').read_text(encoding='utf-8'))
    check_addons(stage/'addons', catalog)
    if catalog.get('licenseService'):
        from protected_content import Archive, key_id
        import zipfile
        rights = json.loads((work/'rights.json').read_text())
        for pack in catalog['packs']:
            grant = rights[pack['keyId']]
            key_bytes = base64.b64decode(grant['key'], validate=True)
            if (key_id(key_bytes) != pack['keyId'] or grant['product'] != pack['product']
                    or grant['channel'] != catalog['channel'] or grant['app'] != catalog['app']):
                raise ValueError('Mismatched license record')
            for pid in pack['files']:
                path = stage/'addons'/pack['id']/'packs'/pack['id']/(pid+'.mvpreset')
                with path.open('rb') as raw, Archive(raw,key_bytes,pid) as source, zipfile.ZipFile(source) as archive:
                    if archive.testzip() is not None or json.loads(archive.read('manifest.json'))['id'] != pid:
                        raise ValueError('Encrypted content failed validation')
    catalog['runtime'] = inventory(stage/'main', catalog['channel'])
    catalog['format'] = 'SonoMotion.catalog.v1'
    sign_catalog(catalog, key, work/'sealed.json')


def sign_catalog(catalog, key, destination):
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives import hashes
    if key.key_size < 3072:
        raise ValueError('Weak catalog key')
    payload = json.dumps(catalog, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    signature = key.sign(payload, padding.PKCS1v15(), hashes.SHA256())
    public = key.public_key()
    public.verify(signature, payload, padding.PKCS1v15(), hashes.SHA256())
    numbers = public.public_numbers()
    def unsigned(number):
        return encode(number.to_bytes((number.bit_length()+7)//8, 'big'))
    envelope = dict(payload=encode(payload), signature=encode(signature),
                    modulus=unsigned(numbers.n), exponent=unsigned(numbers.e))
    with destination.open('x', encoding='ascii') as target:
        json.dump(envelope, target)


def portable(root, destination):
    # Only the public verification material is embedded. The build key is ephemeral.
    from cryptography.hazmat.primitives.asymmetric import rsa
    catalog = dict(format='SonoMotion.catalog.v1', channel='Portable',
                   runtime=inventory(root, 'Portable'))
    sign_catalog(catalog, rsa.generate_private_key(public_exponent=65537, key_size=3072), destination)


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == "--portable":
        portable(Path(sys.argv[2]), Path(sys.argv[3]))
        sys.exit(0)
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('stage', type=Path)
    cli.add_argument('key', type=Path)
    args = cli.parse_args()
    if args.key.resolve().is_relative_to(args.stage.resolve()):
        cli.error('Keep the private key outside the staging directory')
    from cryptography.hazmat.primitives.serialization import load_pem_private_key
    key = load_pem_private_key(args.key.read_bytes(), password=getpass.getpass('Catalog key password: ').encode())
    seal(args.stage, key)
