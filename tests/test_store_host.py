"""Windows-only cross-language test. No Steam DLL or Store account is invoked."""
from pathlib import Path
import json
import subprocess
import sys
import tempfile

from cryptography.hazmat.primitives.asymmetric import rsa
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from stores.seal import seal


def verify(channel, stage, key):
    root = stage/'main'
    work = stage/'private'
    work.mkdir(parents=True)
    for name in ['SONOMOTION-engine.exe', '_internal/web/index.html', '_internal/web/style.css',
                 '_internal/web/app.js','_internal/web/engine.js', '_internal/ffmpeg.exe',
                 'SonoSteam.dll','steam_api64.dll']:
        path = root/name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b'fixture')
    (work/'catalog.json').write_text(json.dumps(dict(channel=channel,app='test',packs=[])))
    seal(stage,key)
    subprocess.run(['dotnet','build','desktop/SONOMOTION.csproj','--no-incremental','-c','Release',
                    '-o',str(work/'out'),'-p:StoreChannel='+channel,
                    '-p:StoreCatalog='+str(work/'sealed.json')],check=True,timeout=240)
    import shutil
    shutil.copytree(work/'out',root,dirs_exist_ok=True)
    cmd = [str(root/'SONOMOTION.exe'),'--verify-store-files']
    subprocess.run(cmd,check=True,timeout=25)
    (root/'_internal/web/engine.js').write_bytes(b'tampered')
    if subprocess.run(cmd,timeout=25).returncode != 23:
        raise AssertionError('Expected rejection of changed engine')
    print(channel,'verified catalog and rejected tampering')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        key = rsa.generate_private_key(public_exponent=65537,key_size=3072)
        for channel in ['Steam','Microsoft']:
            verify(channel,Path(tmp)/channel,key)
