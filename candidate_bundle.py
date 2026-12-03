"""Pin audited FFmpeg archives for internal Windows packaging."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import stat
import sys
import zipfile

SOURCE_PIN='51569f3e8b0f05c29e8abb7182441fd23cf95e49d124f91fa08f24f3ea4cb4c6'
BINARY_PIN='2d97c7db7048d6389b0639c9d118c00cf283e194b284d9b5ecece0004bab3572'
TAG='ffmpeg-evidence-47092927403'
PROVIDER='sonomotion-ffmpeg-candidate'
NOTICE_SCHEMA=3
MANIFEST='SHA256SUMS.json'
PUBLIC_SOURCE_BASE='https://github.com/BauRP/SONOMOTION/releases/download/ffmpeg-corresponding-source-47092927403/'
PUBLIC_SOURCE_NOTICE='FFmpeg-SOURCE.txt'
PUBLIC_SOURCE_EVIDENCE='source-delivery-evidence.json'

def sha(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def read_pin(path,pin):
    if not path.is_file() or path.is_symlink() or sha(path)!=pin:
        raise ValueError('Invalid pinned FFmpeg manifest: '+str(path))
    return json.loads(path.read_text(encoding='utf-8'))

def verify_file(path,entry):
    if not path.is_file() or path.is_symlink() or path.stat().st_size!=entry['bytes'] or sha(path)!=entry['sha256']:
        raise ValueError('FFmpeg file mismatch: '+str(path))

def unpack(archive,root,pin):
    root.mkdir(parents=True,exist_ok=False)
    with zipfile.ZipFile(archive) as z:
        files={}
        seen=set()
        for i in z.infolist():
            name=i.filename.rstrip('/')
            p=PurePosixPath(name)
            if (not name or p.is_absolute() or p.as_posix()!=name or '..' in p.parts
                or '\\' in name or ':' in name or name.casefold() in seen
                or stat.S_ISLNK(i.external_attr >> 16)):
                raise ValueError('Unsafe retained ZIP entry: '+name)
            seen.add(name.casefold())
            if not i.is_dir(): files[name]=i
        if MANIFEST not in files or files[MANIFEST].file_size>2*1024*1024:
            raise ValueError('Missing retained manifest')
        raw=z.read(files[MANIFEST])
        if hashlib.sha256(raw).hexdigest()!=pin:
            raise ValueError('Wrong retained manifest')
        entries=json.loads(raw)
        if set(files)!=set(entries)|{MANIFEST} or sum(i.file_size for i in files.values())>512*1024*1024:
            raise ValueError('Wrong retained archive file list or size')
        for name,i in files.items():
            if name!=MANIFEST and i.file_size!=entries[name]['bytes']:
                raise ValueError('Wrong retained entry size')
            dest=root.joinpath(*PurePosixPath(name).parts)
            dest.parent.mkdir(parents=True,exist_ok=True)
            with z.open(i) as src,dest.open('xb') as out:
                shutil.copyfileobj(src,out,1024*1024)
            if name!=MANIFEST: verify_file(dest,entries[name])

def prepare(archive_dir,root):
    archive_dir,root=Path(archive_dir),Path(root)
    root.mkdir(parents=True,exist_ok=False)
    unpack(archive_dir/'ffmpeg-source-evidence.zip',root/'source',SOURCE_PIN)
    unpack(archive_dir/'ffmpeg-windows-x64.zip',root/'binary',BINARY_PIN)
    if (root/'binary/source-manifest.sha256').read_text().strip()!=SOURCE_PIN:
        raise ValueError('Retained source association mismatch')

def provenance(binaries):
    return {'distribution':PROVIDER,'version':'n8.1.4','sha256':binaries['ffmpeg.exe']['sha256'],
            'size':binaries['ffmpeg.exe']['bytes'],'source_manifest_sha256':SOURCE_PIN,
            'binary_manifest_sha256':BINARY_PIN,'qualification_run':'47092927403',
            'audit_run':'47096587256','retention_run':'47097642812',
            'internal_archive_tag':TAG,'public_release_cleared':False}

def notice_entries(sources):
    result={}
    for name,entry in sources.items():
        if name.startswith('notices/'):
            if len(PurePosixPath(name).parts)!=2 or PurePosixPath(name).name in result:
                raise ValueError('Invalid source notice path')
            result[PurePosixPath(name).name]=entry
    if not result: raise ValueError('Missing source notices')
    return result

def collect_candidate(destination,bundled,retained):
    destination,retained=Path(destination),Path(retained)
    source,binary=retained/'source',retained/'binary'
    sources=read_pin(source/MANIFEST,SOURCE_PIN)
    binaries=read_pin(binary/MANIFEST,BINARY_PIN)
    verify_file(Path(bundled),binaries['ffmpeg.exe'])
    verify_file(binary/'source-manifest.sha256',binaries['source-manifest.sha256'])
    if (binary/'source-manifest.sha256').read_text().strip()!=SOURCE_PIN:
        raise ValueError('Wrong source association')
    shutil.copyfile(source/MANIFEST,destination/'ffmpeg-source-manifest.json')
    shutil.copyfile(binary/MANIFEST,destination/'ffmpeg-binary-manifest.json')
    folder=destination/'ffmpeg-source-notices'
    folder.mkdir(exist_ok=False)
    for name,entry in notice_entries(sources).items():
        verify_file(source/'notices'/name,entry)
        shutil.copyfile(source/'notices'/name,folder/name)
    verify_file(binary/'LICENSE.txt',binaries['LICENSE.txt'])
    shutil.copyfile(binary/'LICENSE.txt',destination/'FFmpeg-LICENSE.txt')
    (destination/'ffmpeg-provenance.json').write_text(json.dumps(provenance(binaries),indent=2),encoding='utf-8')

def render_public_source_notice(result):
    if not isinstance(result,dict):
        raise ValueError('Invalid public source evidence')
    if (result.get('public_access_verified') is not True
            or result.get('source_only_verified') is not True
            or result.get('public_release_cleared') is not False
            or result.get('public_source_base') != PUBLIC_SOURCE_BASE
            or result.get('source_manifest_sha256') != SOURCE_PIN
            or result.get('binary_manifest_sha256') != BINARY_PIN):
        raise ValueError('Public source delivery has not been verified')
    binary_hash=result.get('ffmpeg_sha256')
    if not isinstance(binary_hash,str) or len(binary_hash)!=64 or any(c not in '0123456789abcdef' for c in binary_hash):
        raise ValueError('Missing exact FFmpeg binary identity')
    return (
        'FFmpeg n8.1.4 - corresponding source / Соответствующие исходники\n'
        'FFmpeg is distributed separately under GPL version 3.\n'
        'Исходники FFmpeg и включённых компонентов доступны бесплатно:\n'
        'Corresponding source and included component sources are available without charge:\n'
        + PUBLIC_SOURCE_BASE+'ffmpeg-source-evidence.zip\n\n'
        'Source manifest: '+PUBLIC_SOURCE_BASE+'ffmpeg-source-manifest.json\n'
        'Binary manifest: '+PUBLIC_SOURCE_BASE+'ffmpeg-binary-manifest.json\n'
        'Checksums: '+PUBLIC_SOURCE_BASE+'SHA256SUMS.txt\n'
        'License: '+PUBLIC_SOURCE_BASE+'FFmpeg-GPLv3.txt\n'
        'Build instructions: '+PUBLIC_SOURCE_BASE+'README.md\n\n'
        'FFmpeg executable SHA-256: '+binary_hash+'\n'
        'Source manifest SHA-256: '+SOURCE_PIN+'\n'
        'Binary manifest SHA-256: '+BINARY_PIN+'\n\n'
        'Public source accessibility verified for this exact source package.\n'
        'This notice is not a patent license or authorization to distribute SONOMOTION.\n'
    )

def verify_source_notice(folder, ffmpeg_sha256):
    notice = folder / PUBLIC_SOURCE_NOTICE
    evidence = folder / PUBLIC_SOURCE_EVIDENCE
    paths = (notice, evidence)
    if not any(path.exists() or path.is_symlink() for path in paths):
        return
    if not ffmpeg_sha256 or any(
            path.is_symlink() or not path.is_file() or path.stat().st_size > 64 * 1024
            for path in paths):
        raise ValueError('Missing or incompatible public source notice and evidence')
    result = json.loads(evidence.read_text(encoding='utf-8'))
    expected = render_public_source_notice(result)
    if result['ffmpeg_sha256'] != ffmpeg_sha256 or notice.read_text(encoding='utf-8') != expected:
        raise ValueError('Public source notice does not match the packaged FFmpeg')


def verify_packaged(root,data):
    root=Path(root)
    folder=root/'THIRD-PARTY-NOTICES'
    sources=read_pin(folder/'ffmpeg-source-manifest.json',SOURCE_PIN)
    binaries=read_pin(folder/'ffmpeg-binary-manifest.json',BINARY_PIN)
    if data!=provenance(binaries) or data['public_release_cleared'] is not False:
        raise ValueError('Invalid candidate provenance')
    read_pin(root/'_internal/ffmpeg-binary-manifest.json',BINARY_PIN)
    verify_file(root/'_internal/ffmpeg.exe',binaries['ffmpeg.exe'])
    verify_file(folder/'FFmpeg-LICENSE.txt',binaries['LICENSE.txt'])
    entries=notice_entries(sources)
    notices=folder/'ffmpeg-source-notices'
    if notices.is_symlink() or set(p.name for p in notices.iterdir())!=set(entries):
        raise ValueError('Wrong candidate notices')
    for name,entry in entries.items(): verify_file(notices/name,entry)
    verify_source_notice(folder, data['sha256'])

if __name__=='__main__':
    if len(sys.argv)!=3: raise SystemExit('Usage: candidate_bundle.py ARCHIVES OUTPUT')
    prepare(sys.argv[1],sys.argv[2])
    print('Pinned retained candidate ready for internal packaging.')
