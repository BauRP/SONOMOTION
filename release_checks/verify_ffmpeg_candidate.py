"""Fail-closed candidate evidence checks. Not a legal clearance certificate."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess

FFREV = 'b591b1fc0f69af869a2462963b96ef8aeeb456b6'
XREV = '0480cb05fa188d37ae87e8f4fd8f1aea3711f7ee'
LAME_HASH = 'ddfe36cab873794038ae2c1210557ad34857a4b6bdc515785d1da9e175b1da1e'
MANIFEST = 'SHA256SUMS.json'

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def records(root):
    entries = {}
    for p in sorted(root.rglob('*')):
        if p.is_symlink():
            raise ValueError('Unexpected symlink: ' + str(p))
        if p.is_file() and p.relative_to(root).as_posix() != MANIFEST:
            entries[p.relative_to(root).as_posix()] = {'sha256': digest(p), 'bytes': p.stat().st_size}
    return entries

def require(root, names):
    for name in names:
        p = root / name
        if not p.is_file() or p.stat().st_size == 0:
            raise ValueError('Missing required evidence: ' + name)

def seal(out, evidence):
    require(out, ['ffmpeg.exe', 'ffprobe.exe', 'LICENSE.txt'])
    require(evidence, [
        'sources/ffmpeg-' + FFREV + '.tar.gz', 'sources/x264-' + XREV + '.tar.gz',
        'sources/lame-3.100.tar.gz', 'source-identities.txt', 'sonomotion-revision.txt',
        'build_ffmpeg_candidate.sh', 'verify_ffmpeg_candidate.py', 'fetch_ubuntu_source.py', 'ffmpeg-candidate.yml',
        'notices/FFmpeg-GPLv3.txt', 'notices/FFmpeg-LICENSE.md', 'notices/x264-COPYING.txt',
        'notices/LAME-COPYING.txt', 'toolchain/packages.tsv', 'toolchain/source-descriptors.txt',
        'configuration/ffmpeg-config.mak', 'configuration/ffmpeg-config.log',
        'configuration/config.h', 'configuration/config_components.h',
        'configuration/ffmpeg-pe-imports.txt', 'configuration/ffprobe-pe-imports.txt',
        'ffmpeg-build.log', 'x264-build.log', 'lame-build.log',
    ])
    if digest(evidence/'sources/lame-3.100.tar.gz') != LAME_HASH:
        raise ValueError('Unexpected LAME source hash')
    if digest(out/'LICENSE.txt') != digest(evidence/'notices/FFmpeg-GPLv3.txt'):
        raise ValueError('FFmpeg license mismatch')
    # Keep an explicit list of the downloaded source packages and require
    # their descriptors and archives, not only package names or URLs.
    toolchain=evidence/'toolchain'
    expected={(line.split('\t')[2],line.split('\t')[3]) for line in (toolchain/'packages.tsv').read_text().splitlines()}
    for line in (toolchain/'packages.tsv').read_text().splitlines():
        package,version,_,_=line.split('\t')
        upstream=version.rsplit('+',1)[0]
        if package=='gcc-mingw-w64-x86-64-win32':
            expected.add(('gcc-'+upstream.split(':')[-1].split('.')[0],upstream.split(':')[-1]))
        elif package=='binutils-mingw-w64-x86-64':
            expected.add(('binutils',upstream))
    found=set()
    for name in (toolchain/'source-descriptors.txt').read_text().splitlines():
        if not re.fullmatch(r'\./[A-Za-z0-9.+~_-]+\.dsc', name):
            raise ValueError('Unsafe source descriptor path')
        descriptor = evidence/'toolchain'/name[2:]
        require(descriptor.parent, [descriptor.name])
        lines = descriptor.read_text().splitlines()
        package=next(line[8:] for line in lines if line.startswith('Source: '))
        version=next(line[9:] for line in lines if line.startswith('Version: '))
        found.add((package,version))
        provenance=descriptor.with_suffix('.provenance.json')
        require(provenance.parent,[provenance.name])
        p=json.loads(provenance.read_text())
        if (p['package'],p['version'])!=(package,version):
            raise ValueError('Source provenance mismatch')
        start = lines.index('Checksums-Sha256:')+1
        count = 0
        for line in lines[start:]:
            if not line.startswith(' '): break
            sha, size, filename = line.split()
            if pathlib.PurePosixPath(filename).name != filename:
                raise ValueError('Unsafe source archive name')
            file = descriptor.parent/filename
            require(file.parent, [file.name])
            if digest(file)!=sha or file.stat().st_size!=int(size):
                raise ValueError('Source archive mismatch: '+filename)
            count += 1
        if not count: raise ValueError('No source archive hashes')
    if expected!=found:
        raise ValueError('Incomplete exact toolchain sources: '+str(expected-found))
    (evidence/MANIFEST).write_text(json.dumps(records(evidence),sort_keys=True,indent=2)+'\n',encoding='utf-8')
    (out/'source-manifest.sha256').write_text(digest(evidence/MANIFEST)+'\n',encoding='ascii')
    (out/MANIFEST).write_text(json.dumps(records(out),sort_keys=True,indent=2)+'\n',encoding='utf-8')
    print('Candidate binary and source evidence sealed; public-release clearance still pending.')

def verify(root):
    expected = json.loads((root/MANIFEST).read_text(encoding='utf-8'))
    if expected != records(root):
        raise ValueError('Missing, extra or changed candidate file')
    require(root,['ffmpeg.exe','ffprobe.exe','LICENSE.txt','source-manifest.sha256'])
    print('Candidate artifact matches the build manifest.')

def windows(root):
    verify(root)
    def run(exe, *args):
        return subprocess.check_output([str(root/exe), *args], stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', timeout=60)
    version = run('ffmpeg.exe','-version')
    license_text = run('ffmpeg.exe','-L')
    encoders = run('ffmpeg.exe','-hide_banner','-encoders')
    if 'sonomotion-candidate' not in version or 'GNU General Public License' not in license_text:
        raise ValueError('Unexpected binary or license')
    if '--enable-nonfree' in version or 'nonfree and unredistributable' in license_text.lower():
        raise ValueError('Nonfree build')
    for codec in ('libx264','aac','libmp3lame','h264_mf'):
        if not re.search(r'^\s*[VAS][A-Z.]{5}\s+'+codec+r'\s',encoders,re.M):
            raise ValueError('Missing encoder: '+codec)
    print(version, license_text, encoders, sep='\n')
    print(run('ffprobe.exe','-version'))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['seal','verify','windows'])
    parser.add_argument('candidate',type=pathlib.Path)
    parser.add_argument('evidence',type=pathlib.Path,nargs='?')
    args = parser.parse_args()
    if args.mode=='seal':
        if args.evidence is None: parser.error('Source evidence is required')
        seal(args.candidate.resolve(),args.evidence.resolve())
    elif args.mode=='verify': verify(args.candidate.resolve())
    else: windows(args.candidate.resolve())
