from pathlib import Path
import sys,tempfile,json,hashlib,zipfile
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import candidate_bundle as c

def entry(raw): return {'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
def pack(path,files):
    manifest=json.dumps({name:entry(data) for name,data in files.items()},sort_keys=True).encode()
    with zipfile.ZipFile(path,'w') as z:
        for name,data in files.items(): z.writestr(name,data)
        z.writestr(c.MANIFEST,manifest)
    return hashlib.sha256(manifest).hexdigest()
def reject(fn):
    try: fn()
    except (ValueError,OSError): return
    raise AssertionError('Unexpected acceptance of invalid candidate')
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    sp=pack(root/'ffmpeg-source-evidence.zip',{'notices/FFmpeg-GPLv3.txt':b'license','notices/x264-COPYING.txt':b'x264'})
    binaries={'ffmpeg.exe':b'candidate','ffprobe.exe':b'probe','LICENSE.txt':b'license','source-manifest.sha256':(sp+'\n').encode()}
    bp=pack(root/'ffmpeg-windows-x64.zip',binaries)
    with patch.multiple(c,SOURCE_PIN=sp,BINARY_PIN=bp):
        retained=root/'retained';c.prepare(root,retained)
        package=root/'package';folder=package/'THIRD-PARTY-NOTICES'
        folder.mkdir(parents=True);(package/'_internal').mkdir()
        binary=package/'_internal/ffmpeg.exe';binary.write_bytes(binaries['ffmpeg.exe'])
        runtime_manifest=package/'_internal/ffmpeg-binary-manifest.json'
        runtime_manifest.write_bytes((retained/'binary'/c.MANIFEST).read_bytes())
        c.collect_candidate(folder,binary,retained)
        data=json.loads((folder/'ffmpeg-provenance.json').read_text())
        c.verify_packaged(package,data)
        saved=runtime_manifest.read_bytes();runtime_manifest.write_bytes(b'{}')
        reject(lambda:c.verify_packaged(package,data))
        runtime_manifest.write_bytes(saved)
        reject(lambda:c.verify_packaged(package,{**data,'public_release_cleared':True}))
        binary.write_bytes(b'wrong');reject(lambda:c.verify_packaged(package,data))
        binary.write_bytes(binaries['ffmpeg.exe'])
        (folder/'ffmpeg-source-notices/x264-COPYING.txt').write_bytes(b'wrong')
        reject(lambda:c.verify_packaged(package,data))
        (folder/'ffmpeg-source-notices/x264-COPYING.txt').write_bytes(b'x264')
        c.verify_packaged(package,data)
        with zipfile.ZipFile(root/'ffmpeg-windows-x64.zip','a') as z: z.writestr('../escape',b'bad')
        reject(lambda:c.prepare(root,root/'bad'))
        assert not (root/'escape').exists()
print('Pinned candidate extraction, provenance and tampering: PASS')
