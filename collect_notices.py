"""Collect upstream notice files from the actual Windows build environment."""
import importlib.metadata as metadata
import json
import pathlib
import shutil
import sys
import hashlib
import base64
import candidate_bundle

FFMPEG_UPSTREAM = {
    '0.6.0': {
        'repository': 'https://github.com/imageio/imageio-binaries',
        'commit': 'f8f64710ea88e7e4a352c0f7d8c0deac9f5fd685',
        'path': 'ffmpeg/ffmpeg-win-x86_64-v7.1.exe',
        'git_blob_sha1': '2f7e6546b8648db9a1e2a7270d02e4569e3fd546',
        'size': 87638016,
    },
}
FFMPEG_LICENSE_NAME = 'FFmpeg-LICENSE.txt'
REQUIRED_NOTICE_PACKAGES = frozenset(('pyinstaller','imageio-ffmpeg'))
NOTICE_SCHEMA = 2
FFMPEG_BUILD_ORIGINS = {
    '0.6.0': {
        'archive': 'https://github.com/GyanD/codexffmpeg/releases/download/7.1/ffmpeg-7.1-essentials_build.zip',
        'archive_sha256': 'fa7d4d7e795db0e2503f49f105f46ed5852386f0cfdd819899be3b65ebde24fc',
        'ffmpeg_revision': 'https://github.com/FFmpeg/FFmpeg/commit/b08d7969c550a804a59511c7b83f2dd8cc0499b8',
        'license_sha256': '8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903',
    },
}


def ffmpeg_upstream_identity(binary, version):
    expected = FFMPEG_UPSTREAM.get(version)
    if expected is None:
        raise ValueError('No verified upstream binary identity for FFmpeg wheel version')
    path = pathlib.Path(binary)
    size = path.stat().st_size
    if size != expected['size']:
        raise ValueError('FFmpeg size does not match upstream Git object')
    digest = hashlib.sha1(usedforsecurity=False)
    digest.update(b'blob ' + str(size).encode('ascii') + bytes((0,)))
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    if digest.hexdigest() != expected['git_blob_sha1']:
        raise ValueError('FFmpeg does not match upstream Git object')
    return dict(expected)


def collect(destination, candidate=False):
    required = frozenset(('pyinstaller',)) if candidate else REQUIRED_NOTICE_PACKAGES
    destination=pathlib.Path(destination)
    destination.mkdir(parents=True,exist_ok=True)
    records=[]
    for name in ('pyinstaller','pyinstaller-hooks-contrib','imageio-ffmpeg','altgraph','packaging','pefile','pywin32-ctypes','setuptools','cryptography','cffi','pycparser','cython'):
        try: dist=metadata.distribution(name)
        except metadata.PackageNotFoundError:
            if name in required:
                raise ValueError('Required build package missing: ' + name)
            continue
        folder=destination/name
        folder.mkdir(exist_ok=True)
        files=[]
        for index,entry in enumerate(dist.files or []):
            parts=entry.parts
            basename=entry.name.lower()
            # Include notices shipped at the installed package root.
            in_metadata=any(part.endswith('.dist-info') for part in parts)
            in_package=(len(parts)==2 and parts[0].lower().replace('-','_')==name.replace('-','_'))
            if not (in_metadata or in_package): continue
            if not (any(part.lower()=='licenses' for part in parts) or basename.startswith(('license','copying','notice','copyright'))): continue
            source=dist.locate_file(entry)
            if source.is_file() and source.stat().st_size:
                target=folder/(str(index)+'-'+entry.name)
                shutil.copyfile(source,target)
                files.append(target.relative_to(destination).as_posix())
        if name in required and not files:
            raise ValueError('Required package notices missing: ' + name)
        records.append({'name':name,'version':dist.version,'license':dist.metadata.get('License-Expression') or dist.metadata.get('License') or '', 'files':files})
    for name in ('LICENSE.txt','LICENSE'):
        source=pathlib.Path(sys.base_prefix)/name
        if source.is_file() and source.stat().st_size:
            shutil.copyfile(source,destination/'Python-LICENSE.txt')
            break
    if not (destination/'Python-LICENSE.txt').is_file() or not (destination/'Python-LICENSE.txt').stat().st_size:
        raise ValueError('Required Python runtime license missing')
    (destination/'inventory.json').write_text(json.dumps({'notice_schema':candidate_bundle.NOTICE_SCHEMA if candidate else NOTICE_SCHEMA,'python':sys.version,'python_license_present':(destination/'Python-LICENSE.txt').exists(),'build_environment_packages':records,'scope':'Inventory of build environment notices; not an exhaustive inventory of embedded binary libraries or a complete redistribution compliance package.'},ensure_ascii=False,indent=2),encoding='utf-8')

def collect_ffmpeg(destination, bundled):
    import imageio_ffmpeg
    source = pathlib.Path(imageio_ffmpeg.get_ffmpeg_exe()).resolve()
    dist = metadata.distribution('imageio-ffmpeg')
    entries = [entry for entry in dist.files or []
               if pathlib.Path(dist.locate_file(entry)).resolve() == source]
    if len(entries) != 1:
        raise ValueError('FFmpeg must originate from the installed imageio-ffmpeg distribution')
    entry = entries[0]
    if entry.hash is None or entry.hash.mode != 'sha256':
        raise ValueError('Missing upstream FFmpeg RECORD SHA-256')
    def digest(path):
        with pathlib.Path(path).open('rb') as stream:
            return hashlib.file_digest(stream, 'sha256').digest()
    binary = digest(source)
    recorded = base64.urlsafe_b64encode(binary).decode('ascii').rstrip('=')
    if recorded != entry.hash.value or binary != digest(bundled):
        raise ValueError('Bundled FFmpeg does not match installed distribution RECORD')
    upstream = ffmpeg_upstream_identity(bundled,dist.version)
    origin = FFMPEG_BUILD_ORIGINS[dist.version]
    license_file = pathlib.Path(__file__).with_name('licenses') / FFMPEG_LICENSE_NAME
    # Use the upstream LF bytes even if Windows Git checked out CRLF lines.
    license_bytes = license_file.read_text(encoding='utf-8').encode('utf-8')
    if hashlib.sha256(license_bytes).hexdigest() != origin['license_sha256']:
        raise ValueError('FFmpeg license does not match the identified upstream archive')
    destination = pathlib.Path(destination)
    (destination / FFMPEG_LICENSE_NAME).write_bytes(license_bytes)
    data = {'distribution':'imageio-ffmpeg','version':dist.version,
            'record_path':entry.as_posix(),'record_sha256':recorded,
            'sha256':binary.hex(),'size':source.stat().st_size,
            'source_status':'corresponding source not verified',
            'upstream_binary':upstream,'build_origin':origin}
    (destination/'ffmpeg-provenance.json').write_text(json.dumps(data,indent=2),encoding='utf-8')

if __name__=='__main__':
    if len(sys.argv)==5 and sys.argv[3]=='--candidate':
        collect(sys.argv[1],candidate=True)
        candidate_bundle.collect_candidate(sys.argv[1],sys.argv[2],sys.argv[4])
    elif len(sys.argv) in (2,3):
        collect(sys.argv[1])
        if len(sys.argv)==3: collect_ffmpeg(sys.argv[1],sys.argv[2])
    else: raise SystemExit('Usage: collect_notices.py DEST [FFMPEG [--candidate RETAINED]]')
