"""Collect upstream notice files from the actual Windows build environment."""
import importlib.metadata as metadata
import json
import pathlib
import shutil
import sys
import hashlib
import base64

FFMPEG_UPSTREAM = {
    '0.6.0': {
        'repository': 'https://github.com/imageio/imageio-binaries',
        'commit': 'f8f64710ea88e7e4a352c0f7d8c0deac9f5fd685',
        'path': 'ffmpeg/ffmpeg-win-x86_64-v7.1.exe',
        'git_blob_sha1': '2f7e6546b8648db9a1e2a7270d02e4569e3fd546',
        'size': 87638016,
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


def collect(destination):
    destination=pathlib.Path(destination)
    destination.mkdir(parents=True,exist_ok=True)
    records=[]
    for name in ('pyinstaller','pyinstaller-hooks-contrib','imageio-ffmpeg','altgraph','packaging','pefile','pywin32-ctypes','setuptools'):
        try: dist=metadata.distribution(name)
        except metadata.PackageNotFoundError: continue
        folder=destination/name
        folder.mkdir(exist_ok=True)
        files=[]
        for index,entry in enumerate(dist.files or []):
            parts=entry.parts
            basename=entry.name.lower()
            if not any(part.endswith('.dist-info') for part in parts): continue
            if not (any(part.lower()=='licenses' for part in parts) or basename.startswith(('license','copying','notice','copyright'))): continue
            source=dist.locate_file(entry)
            if source.is_file():
                target=folder/(str(index)+'-'+entry.name)
                shutil.copyfile(source,target)
                files.append(target.relative_to(destination).as_posix())
        records.append({'name':name,'version':dist.version,'license':dist.metadata.get('License-Expression') or dist.metadata.get('License') or '', 'files':files})
    for name in ('LICENSE.txt','LICENSE'):
        source=pathlib.Path(sys.base_prefix)/name
        if source.is_file():
            shutil.copyfile(source,destination/'Python-LICENSE.txt')
            break
    (destination/'inventory.json').write_text(json.dumps({'python':sys.version,'python_license_present':(destination/'Python-LICENSE.txt').exists(),'build_environment_packages':records,'scope':'Inventory of build environment notices; not an exhaustive inventory of embedded binary libraries or a complete redistribution compliance package.'},ensure_ascii=False,indent=2),encoding='utf-8')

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
    data = {'distribution':'imageio-ffmpeg','version':dist.version,
            'record_path':entry.as_posix(),'record_sha256':recorded,
            'sha256':binary.hex(),'size':source.stat().st_size,
            'source_status':'corresponding source not verified',
            'upstream_binary':ffmpeg_upstream_identity(bundled,dist.version)}
    (pathlib.Path(destination)/'ffmpeg-provenance.json').write_text(json.dumps(data,indent=2),encoding='utf-8')

if __name__=='__main__':
    collect(sys.argv[1])
    if len(sys.argv) > 2:
        collect_ffmpeg(sys.argv[1], sys.argv[2])
