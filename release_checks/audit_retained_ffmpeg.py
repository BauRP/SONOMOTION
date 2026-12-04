"""Audit the already qualified FFmpeg pair; no rebuild and no legal clearance."""
import argparse
import json
import pathlib
import re
import tarfile
from verify_ffmpeg_candidate import FFREV, XREV, LAME_HASH, MANIFEST, digest, records, verify, require

KNOWN_ARCHIVES = set("""libavdevice.a libavfilter.a libavformat.a libavcodec.a libswresample.a
libswscale.a libavutil.a libx264.a libmp3lame.a libpsapi.a libole32.a libstrmiids.a
libuuid.a liboleaut32.a libshlwapi.a libgdi32.a libm.a libatomic.a libvfw32.a
libuser32.a libbcrypt.a libshell32.a libmingw32.a libgcc.a libgcc_eh.a
libmoldname.a libmingwex.a libmsvcrt.a libkernel32.a libadvapi32.a""".split())
REQUIRED_ARCHIVES = {'libavcodec.a','libavformat.a','libavutil.a','libx264.a','libmp3lame.a','libgcc.a','libmingw32.a'}
SYSTEM_DLLS = set("""advapi32.dll bcrypt.dll gdi32.dll kernel32.dll msvcrt.dll ole32.dll
oleaut32.dll psapi.dll shell32.dll shlwapi.dll user32.dll vfw32.dll avicap32.dll
avifil32.dll winmm.dll ws2_32.dll ntdll.dll secur32.dll crypt32.dll comdlg32.dll
version.dll setupapi.dll imm32.dll d3d11.dll dxgi.dll mfplat.dll mf.dll
mfuuid.dll cfgmgr32.dll normaliz.dll rpcrt4.dll""".split())

def same_notice(root, archive, member, notice):
    with tarfile.open(root/'sources'/archive, 'r:gz') as source:
        entry = source.getmember(member)
        if not entry.isfile() or not 0 < entry.size <= 1024*1024:
            raise ValueError('Invalid source license member: '+member)
        with source.extractfile(entry) as stream:
            if stream.read() != (root/'notices'/notice).read_bytes():
                raise ValueError('Source notice differs: '+notice)

def verify_mfuuid_source(source, packages):
    # Media Foundation GUID definitions are compiled from MinGW-w64 CRT,
    # not a separate proprietary redistributable. Admit this archive only
    # when its exact toolchain source, build rule and notice are present.
    rows=[p for p in packages if p['package']=='mingw-w64-x86-64-dev']
    if len(rows)!=1 or rows[0]['source']!='mingw-w64':
        raise ValueError('Missing exact MinGW-w64 x64 development package')
    version=rows[0]['source_version']
    if not re.fullmatch(r'[0-9][A-Za-z0-9.+~_-]*',version):
        raise ValueError('Invalid MinGW-w64 source version')
    root=source/'toolchain'
    descriptor=root/('mingw-w64_'+version+'.dsc')
    lines=descriptor.read_text().splitlines()
    if 'Source: mingw-w64' not in lines or 'Version: '+version not in lines:
        raise ValueError('MinGW-w64 descriptor identity mismatch')
    archives={}
    for line in lines[lines.index('Checksums-Sha256:')+1:]:
        if not line.startswith(' '): break
        sha,size,name=line.split()
        if pathlib.PurePosixPath(name).name!=name or name in archives:
            raise ValueError('Invalid MinGW-w64 source filename')
        file=root/name
        if file.stat().st_size!=int(size) or digest(file)!=sha:
            raise ValueError('MinGW-w64 source hash mismatch: '+name)
        archives[name]=file
    upstream=[p for n,p in archives.items() if re.fullmatch(r'mingw-w64_.*\.orig\.tar\.(bz2|xz|gz)',n)]
    debian=[p for n,p in archives.items() if n.endswith('.debian.tar.xz')]
    if len(upstream)!=1 or len(debian)!=1:
        raise ValueError('Missing MinGW-w64 upstream or packaging source')
    with tarfile.open(upstream[0],'r:*') as archive:
        def member(suffix):
            matches=[m for m in archive.getmembers() if m.name.endswith(suffix)]
            if len(matches)!=1 or not matches[0].isfile() or not 0<matches[0].size<=2*1024*1024:
                raise ValueError('Missing or invalid MinGW-w64 member: '+suffix)
            with archive.extractfile(matches[0]) as stream:
                return stream.read()
        unit=member('/mingw-w64-crt/libsrc/mfuuid.c')
        rule=member('/mingw-w64-crt/Makefile.am')
        if not all(x in rule for x in (b'src_libmfuuid=libsrc/mfuuid.c',b'lib64_LIBRARIES += lib64/libmfuuid.a',b'lib64_libmfuuid_a_SOURCES = $(src_libmfuuid)')) or b'#include <initguid.h>' not in unit or b'#include <mfapi.h>' not in unit:
            raise ValueError('MinGW-w64 Media Foundation GUID build rule changed; review required')
    with tarfile.open(debian[0],'r:*') as archive:
        notice=archive.getmember('debian/copyright')
        if not notice.isfile() or not 0<notice.size<=1024*1024:
            raise ValueError('Invalid MinGW-w64 copyright member')
        with archive.extractfile(notice) as stream:
            if stream.read()!=(source/'notices/mingw-w64-x86-64-dev-copyright.txt').read_bytes():
                raise ValueError('MinGW-w64 package notice differs from source')
    return {'archive':'libmfuuid.a','package':rows[0]['package'],'source_version':version,
            'source_member':'mingw-w64-crt/libsrc/mfuuid.c','source_sha256':digest(upstream[0]),
            'notice_matches':True}

def audit(candidate, source):
    verify(candidate)
    if json.loads((source/MANIFEST).read_text(encoding='utf-8')) != records(source):
        raise ValueError('Source artifact differs from sealed manifest')
    if (candidate/'source-manifest.sha256').read_text().strip() != digest(source/MANIFEST):
        raise ValueError('Binary and source artifacts do not belong together')
    if digest(source/'sources/lame-3.100.tar.gz') != LAME_HASH:
        raise ValueError('LAME source hash mismatch')
    for args in [
        ('ffmpeg-'+FFREV+'.tar.gz','ffmpeg/COPYING.GPLv3','FFmpeg-GPLv3.txt'),
        ('ffmpeg-'+FFREV+'.tar.gz','ffmpeg/LICENSE.md','FFmpeg-LICENSE.md'),
        ('x264-'+XREV+'.tar.gz','x264/COPYING','x264-COPYING.txt'),
        ('lame-3.100.tar.gz','lame-3.100/COPYING','LAME-COPYING.txt'),
    ]:
        same_notice(source,*args)
    if digest(candidate/'LICENSE.txt') != digest(source/'notices/FFmpeg-GPLv3.txt'):
        raise ValueError('Bundled GPL differs')
    cfg=(source/'configuration/config.h').read_text()
    for flag,value in [('GPL',1),('VERSION3',1),('LIBX264',1),('LIBMP3LAME',1),('NONFREE',0),('NETWORK',0)]:
        if not re.search(r'^#define CONFIG_'+flag+r' '+str(value)+r'$',cfg,re.M):
            raise ValueError('Unexpected build configuration: '+flag)
    packages=[]
    for row in (source/'toolchain/packages.tsv').read_text().splitlines():
        package,version,name,source_version=row.split('\t')
        require(source/'notices',[package+'-copyright.txt'])
        packages.append(dict(package=package,version=version,source=name,source_version=source_version))
    # Inspect the actual linker trace, not the list of packages installed on the runner.
    log=(source/'ffmpeg-build.log').read_text(errors='replace')
    archives=set(re.findall(r'\b(lib[A-Za-z0-9_+.-]+\.a)\b',log))
    missing=REQUIRED_ARCHIVES-archives
    # Keep unknown libraries fail-closed; libmfuuid is conditional, not a blanket allowlist addition.
    classified=[]
    if 'libmfuuid.a' in archives:
        if not re.search(r'^#define CONFIG_MEDIAFOUNDATION 1
    imports={}
    for name in ('ffmpeg','ffprobe'):
        dump=(source/'configuration'/(name+'-pe-imports.txt')).read_text(errors='replace')
        imports[name]=sorted(set(re.findall(r'DLL Name:\s*([^\s]+)',dump,re.I)),key=str.lower)
        if not imports[name]:
            raise ValueError('Missing PE import list: '+name)
    unknown_dlls=sorted({d for ds in imports.values() for d in ds if d.lower() not in SYSTEM_DLLS})
    provenance=[]
    for p in sorted((source/'toolchain').glob('*.provenance.json')):
        provenance.append(json.loads(p.read_text()))
    result={'source_manifest_sha256':digest(source/MANIFEST),'candidate_manifest_sha256':digest(candidate/MANIFEST),
            'linked_archive_names':sorted(archives),'missing_expected_archives':sorted(missing),
            'unclassified_archives':sorted(unknown),'pe_imports':imports,'unclassified_dlls':unknown_dlls,
            'toolchain_packages':packages,'source_provenance':provenance,'verified_additional_archives':classified,
            'notice_matches':True,'public_release_cleared':False}
    print(json.dumps(result,indent=2,sort_keys=True))
    if missing or unknown or unknown_dlls:
        raise ValueError('Review linker/import exceptions before migration')
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('candidate',type=pathlib.Path)
    parser.add_argument('source',type=pathlib.Path)
    args=parser.parse_args()
    audit(args.candidate,args.source)
,cfg,re.M):
            raise ValueError('Unexpected Media Foundation GUID archive')
        classified.append(verify_mfuuid_source(source,packages))
    unknown=archives-KNOWN_ARCHIVES-{p['archive'] for p in classified}
    imports={}
    for name in ('ffmpeg','ffprobe'):
        dump=(source/'configuration'/(name+'-pe-imports.txt')).read_text(errors='replace')
        imports[name]=sorted(set(re.findall(r'DLL Name:\s*([^\s]+)',dump,re.I)),key=str.lower)
        if not imports[name]:
            raise ValueError('Missing PE import list: '+name)
    unknown_dlls=sorted({d for ds in imports.values() for d in ds if d.lower() not in SYSTEM_DLLS})
    provenance=[]
    for p in sorted((source/'toolchain').glob('*.provenance.json')):
        provenance.append(json.loads(p.read_text()))
    result={'source_manifest_sha256':digest(source/MANIFEST),'candidate_manifest_sha256':digest(candidate/MANIFEST),
            'linked_archive_names':sorted(archives),'missing_expected_archives':sorted(missing),
            'unclassified_archives':sorted(unknown),'pe_imports':imports,'unclassified_dlls':unknown_dlls,
            'toolchain_packages':packages,'source_provenance':provenance,
            'notice_matches':True,'public_release_cleared':False}
    print(json.dumps(result,indent=2,sort_keys=True))
    if missing or unknown or unknown_dlls:
        raise ValueError('Review linker/import exceptions before migration')
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('candidate',type=pathlib.Path)
    parser.add_argument('source',type=pathlib.Path)
    args=parser.parse_args()
    audit(args.candidate,args.source)
