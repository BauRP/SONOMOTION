from pathlib import Path
import sys
import tempfile
import json
import zipfile
import struct
import hashlib
import base64
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from candidate_bundle import PUBLIC_SOURCE_EVIDENCE, PUBLIC_SOURCE_NOTICE
from windows_payload import DESKTOP_REQUIRED
from package_inventory import REQUIRED, MANIFEST, STOCK, WALK_RIG_PACKAGED, verify_ffmpeg_provenance, write_inventory, verify_inventory
from collect_notices import FFMPEG_BUILD_ORIGINS, FFMPEG_LICENSE_NAME, FFMPEG_UPSTREAM, ffmpeg_upstream_identity


def reject(root):
    try:
        verify_inventory(root)
    except ValueError:
        return
    raise AssertionError('Unexpectedly accepted damaged package')


def reject_origin(root, message):
    try:
        verify_ffmpeg_provenance(root)
    except ValueError as exc:
        assert message in str(exc), exc
    else:
        raise AssertionError('Unexpectedly accepted invalid FFmpeg build origin')


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    for name in REQUIRED:
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b'fixture')
    def pe_fixture(machine=0x8664, magic=0x20b, flags=2):
        result = bytearray(512)
        result[:2] = b'MZ'
        struct.pack_into('<I', result, 60, 64)
        result[64:68] = bytes((80, 69, 0, 0))
        struct.pack_into('<HHIIIHH', result, 68, machine, 1, 0, 0, 0, 240, flags)
        struct.pack_into('<H', result, 88, magic)
        assert len(result) == 512 and result[64:68].hex() == '50450000'
        return bytes(result)
    for name in (*DESKTOP_REQUIRED, '_internal/ffmpeg.exe'):
        (root / name).write_bytes(pe_fixture(flags=0x2002 if name.endswith('.dll') else 2))
    notices = root / 'THIRD-PARTY-NOTICES'
    for name in ('pyinstaller', 'imageio-ffmpeg'):
        (notices / name).mkdir()
        (notices / name / 'LICENSE.txt').write_text('notice', encoding='utf-8')
    notice_inventory = {'python':'3.12 fixture','python_license_present':False,
                        'build_environment_packages':[{'name':name,'version':'1','files':[name+'/LICENSE.txt']} for name in ('pyinstaller','imageio-ffmpeg')]}
    notice_path = notices / 'inventory.json'
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    digest = hashlib.sha256(pe_fixture()).digest()
    fixture_blob = hashlib.sha1(b'blob ' + str(len(pe_fixture())).encode('ascii') + bytes((0,)) + pe_fixture(), usedforsecurity=False).hexdigest()
    FFMPEG_UPSTREAM['1'] = {'repository':'fixture','commit':'fixture','path':'fixture.exe','git_blob_sha1':fixture_blob,'size':len(pe_fixture())}
    assert ffmpeg_upstream_identity(root / '_internal/ffmpeg.exe', '1') == FFMPEG_UPSTREAM['1']
    provenance = {'distribution':'imageio-ffmpeg','version':'1',
                  'record_path':'imageio_ffmpeg/binaries/ffmpeg-win64.exe',
                  'record_sha256':base64.urlsafe_b64encode(digest).decode('ascii').rstrip('='),
                  'sha256':digest.hex(),'size':len(pe_fixture()),
                  'source_status':'corresponding source not verified','upstream_binary':dict(FFMPEG_UPSTREAM['1'])}
    provenance_path = notices / 'ffmpeg-provenance.json'
    provenance_path.write_text(json.dumps(provenance), encoding='utf-8')
    presets = root / '_internal/Визуализации'
    presets.mkdir()
    def stock(preset, scene=None):
        with zipfile.ZipFile(presets / (preset + '.mvpreset'), 'w') as z:
            assets = list(WALK_RIG_PACKAGED) if preset == '03-walk' else COLLECTION_ASSETS.get(STOCK[preset], [])
            z.writestr('manifest.json', json.dumps({'version':1,'id':preset,'name':preset,'scene':scene or STOCK[preset], 'assets':assets}))
            for asset in assets:
                z.writestr(asset, (Path(__file__).resolve().parents[1]/'research/animation/performers'/asset).read_bytes() if asset.endswith('.glb') else b'fixture')
    from make_presets import rows, COLLECTION_ASSETS
    assert STOCK == {row[0]: row[2] for row in rows}, 'Installer inventory must match stock generator exactly'
    for preset in STOCK:
        stock(preset)
    original = write_inventory(root)
    verify_inventory(root)
    # A valid old Walk archive must not accidentally become the new installer
    # payload: all eight new articulated sprite sheets are mandatory.
    walk = presets / '03-walk.mvpreset'
    complete_walk = walk.read_bytes()
    with zipfile.ZipFile(walk, 'w') as z:
        z.writestr('manifest.json', json.dumps({'version':1,'id':'03-walk','name':'Walk','scene':'walk'}))
    try:
        write_inventory(root)
    except ValueError as exc:
        assert '03-walk' in str(exc)
    else:
        raise AssertionError('Certified a Walk package without its new rig')
    walk.write_bytes(complete_walk)
    verify_inventory(root)
    # Rebuilding a manifest must never certify a missing or damaged launcher dependency.
    for name in DESKTOP_REQUIRED:
        component = root / name
        saved = component.read_bytes()
        for invalid in (None, b'', b'not PE'):
            if invalid is None: component.unlink()
            else: component.write_bytes(invalid)
            try:
                write_inventory(root)
            except ValueError as exc:
                assert name in str(exc), exc
            else:
                raise AssertionError('Certified invalid desktop component: ' + name)
            finally:
                component.write_bytes(saved)
        verify_inventory(root)
    (notices / PUBLIC_SOURCE_NOTICE).write_text('Another binary', encoding='utf-8')
    (notices / PUBLIC_SOURCE_EVIDENCE).write_text('{}', encoding='utf-8')
    reject_origin(root, 'Missing or incompatible public source notice and evidence')
    (notices / PUBLIC_SOURCE_NOTICE).unlink()
    (notices / PUBLIC_SOURCE_EVIDENCE).unlink()
    inventory_file = root / MANIFEST
    reordered = {**original, 'files': list(reversed(original['files']))}
    inventory_file.write_text(json.dumps(reordered), encoding='utf-8')
    verify_inventory(root)
    duplicate = {**original, 'files': [*original['files'], original['files'][0]]}
    inventory_file.write_text(json.dumps(duplicate), encoding='utf-8')
    reject(root)
    invalid = {**original, 'files': [{'path': None}, *original['files'][1:]]}
    inventory_file.write_text(json.dumps(invalid), encoding='utf-8')
    reject(root)
    assert write_inventory(root) == original
    for field, value in [('sha256','0'*64),('record_sha256','incorrect'),('version','wrong'),('record_path','../ffmpeg.exe'),('size',0),('source_status','verified'),('upstream_binary',{})]:
        provenance_path.write_text(json.dumps({**provenance,field:value}), encoding='utf-8')
        try:
            write_inventory(root)
        except ValueError:
            pass
        else:
            raise AssertionError('Accepted inconsistent FFmpeg provenance')
    provenance_path.write_text(json.dumps(provenance), encoding='utf-8')
    verify_inventory(root)
    license_bytes = (Path(__file__).resolve().parents[1] / 'licenses' / FFMPEG_LICENSE_NAME).read_text(encoding='utf-8').encode('utf-8')
    origin = FFMPEG_BUILD_ORIGINS['0.6.0']
    FFMPEG_BUILD_ORIGINS['1'] = origin
    license_path = notices / FFMPEG_LICENSE_NAME
    upgraded_provenance = {**provenance, 'build_origin': origin}
    provenance_path.write_text(json.dumps(upgraded_provenance), encoding='utf-8')
    reject_origin(root, 'Missing or inconsistent FFmpeg build origin and license')
    license_path.write_bytes(license_bytes)
    upgraded = write_inventory(root)
    assert any(f['path'] == 'THIRD-PARTY-NOTICES/' + FFMPEG_LICENSE_NAME and f['sha256'] == origin['license_sha256'] for f in upgraded['files'])
    verify_inventory(root)
    license_path.write_bytes(b'wrong license')
    reject_origin(root, 'FFmpeg license does not match its upstream archive')
    license_path.write_bytes(license_bytes)
    provenance_path.write_text(json.dumps({**provenance, 'build_origin':{}}), encoding='utf-8')
    reject_origin(root, 'Missing or inconsistent FFmpeg build origin and license')
    provenance_path.write_text(json.dumps(provenance), encoding='utf-8')
    reject_origin(root, 'Missing or inconsistent FFmpeg build origin and license')
    license_path.unlink()
    write_inventory(root)
    verify_inventory(root)
    # Failed replacement leaves the previous inventory and no temporary file.
    from unittest.mock import patch
    previous = (root / MANIFEST).read_bytes()
    with patch('package_inventory.os.replace', side_effect=OSError('simulated failure')):
        try:
            write_inventory(root)
        except OSError:
            pass
        else:
            raise AssertionError('Unexpected inventory replacement success')
    assert (root / MANIFEST).read_bytes() == previous
    assert not list(root.glob('.inventory-*.tmp'))
    assert write_inventory(root) == original
    assert all(f['path'] != MANIFEST for f in original['files'])
    binary = root / '_internal/ffmpeg.exe'
    binary.write_bytes(b'changed')
    reject(root)
    binary.write_bytes(pe_fixture())
    verify_inventory(root)
    # Same length, different bytes: RECORD alone must not certify upstream.
    modified = bytearray(pe_fixture()); modified[-1] = 1
    binary.write_bytes(modified)
    try:
        ffmpeg_upstream_identity(binary, '1')
    except ValueError:
        pass
    else:
        raise AssertionError('Unexpectedly matched modified upstream binary')
    binary.write_bytes(pe_fixture())
    for invalid in (pe_fixture(0x14c, 0x10b), pe_fixture(flags=0x2002), pe_fixture()[:100], b'not an exe'):
        binary.write_bytes(invalid)
        try:
            write_inventory(root)
        except ValueError:
            pass
        else:
            raise AssertionError('Accepted wrong executable architecture or damaged header')
    binary.write_bytes(pe_fixture())
    verify_inventory(root)
    first = presets / '01-stage.mvpreset'
    original_preset = first.read_bytes()
    first.unlink()
    reject(root)
    first.write_bytes(original_preset)
    first.rename(presets / 'wrong.mvpreset')
    reject(root)
    (presets / 'wrong.mvpreset').rename(first)
    stock('01-stage','halo')
    reject(root)
    try:
        write_inventory(root)
    except ValueError:
        pass
    else:
        raise AssertionError('Accepted wrong stock identity before inventory creation')
    first.write_bytes(b'not a zip')
    reject(root)
    def invalid_stock(manifest, resources=()):
        with zipfile.ZipFile(first, 'w') as z:
            z.writestr('manifest.json', json.dumps(manifest))
            for name, content in resources:
                z.writestr(name, content)
        try:
            write_inventory(root)
        except ValueError:
            return
        raise AssertionError('Accepted invalid stock package at creation')
    base = {'version':1,'id':'01-stage','name':'Stage','scene':'stage'}
    invalid_stock({**base, 'assets':['missing.png']})
    invalid_stock(base, [('../outside.png', b'x')])
    invalid_stock({**base, 'bindings':{'burst':{'channel':'unknown','gain':1}}})
    # Corrupt a declared ZIP member without changing its recorded CRC.
    with zipfile.ZipFile(first, 'w', compression=zipfile.ZIP_STORED) as z:
        z.writestr('manifest.json', json.dumps({**base,'assets':['cover.png']}))
        z.writestr('cover.png', b'CRC-SAMPLE-UNIQUE')
    first.write_bytes(first.read_bytes().replace(b'CRC-SAMPLE-UNIQUE', b'CRC-SAMPLE-BROKEN'))
    try:
        write_inventory(root)
    except ValueError:
        pass
    else:
        raise AssertionError('Accepted resource with wrong CRC')
    first.write_bytes(original_preset)
    verify_inventory(root)
    def reject_notice_write():
        try:
            write_inventory(root)
        except ValueError:
            return
        raise AssertionError('Accepted invalid notice references')
    license_file = notices / 'pyinstaller/LICENSE.txt'
    license_file.unlink()
    reject_notice_write()
    license_file.write_text('notice', encoding='utf-8')
    notice_inventory['build_environment_packages'][0]['files'] = ['../README.md']
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    reject_notice_write()
    notice_inventory['build_environment_packages'][0]['files'] = ['pyinstaller/LICENSE.txt']
    notice_inventory['python_license_present'] = True
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    reject_notice_write()
    notice_inventory['python_license_present'] = False
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    verify_inventory(root)
    # New bundles require actual runtime notices, not just metadata rows.
    notice_inventory['notice_schema'] = 2
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    reject_notice_write()
    python_license = notices / 'Python-LICENSE.txt'
    python_license.write_text('runtime license', encoding='utf-8')
    notice_inventory['python_license_present'] = True
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    write_inventory(root); verify_inventory(root)
    notice_inventory['build_environment_packages'][0]['files'] = []
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    reject_notice_write()
    notice_inventory['build_environment_packages'][0]['files'] = ['pyinstaller/LICENSE.txt']
    notice_inventory['notice_schema'] = 99
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    reject_notice_write()
    notice_inventory.pop('notice_schema')
    notice_inventory['python_license_present'] = False
    python_license.unlink()
    notice_path.write_text(json.dumps(notice_inventory), encoding='utf-8')
    write_inventory(root); verify_inventory(root)
    extra = root / 'extra.dll'
    extra.write_bytes(b'extra')
    reject(root)
    extra.unlink()
    (root / 'README.md').write_bytes(b'')
    reject(root)
    (root / 'README.md').write_bytes(b'fixture')
    verify_inventory(root)
print('Portable payload inventory, tampering, missing and extra files: PASS')
