"""Windows-only cross-language test. No Steam DLL or Store account is invoked."""
from pathlib import Path
import json
import os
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
    if channel=='Portable':
        from stores.seal import portable
        portable(root, work/'sealed.json')
        props=['-p:PortableCatalog='+str(work/'sealed.json')]
    else:
        seal(stage,key)
        props=['-p:StoreChannel='+channel,'-p:StoreCatalog='+str(work/'sealed.json')]
    subprocess.run(['dotnet','build','desktop/SONOMOTION.csproj','--no-incremental','-c','Release',
                    '-o',str(work/'out'),*props],check=True,timeout=240)
    subprocess.run(['pwsh','-NoProfile','-File','release_checks/protect_host.ps1',
                    '-HostDirectory',str(work/'out'),'-PrivateDirectory',str(work/'host-map')],
                   check=True,timeout=180)
    subprocess.run([sys.executable,'tests/test_branding.py','--exe',str(work/'out/SONOMOTION.exe')],
                   check=True,timeout=60)
    import shutil
    shutil.copytree(work/'out',root,dirs_exist_ok=True)
    cmd = [str(root/'SONOMOTION.exe'),'--verify-store-files']
    log = work/'diagnostic.txt'
    env = dict(os.environ, SONOMOTION_SMOKE_LOG=str(log))
    if subprocess.run(cmd,env=env,timeout=25).returncode:
        raise AssertionError(log.read_text(encoding='utf-8') if log.exists() else 'Verification failed')
    (root/'_internal/web/engine.js').write_bytes(b'tampered')
    if (subprocess.run(cmd,env=env,timeout=25).returncode != 23 or
            '_internal/web/engine.js' not in log.read_text(encoding='utf-8')):
        raise AssertionError('Expected rejection of changed engine')
    print(channel,'verified catalog and rejected tampering')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        key = rsa.generate_private_key(public_exponent=65537,key_size=3072)
        failures = []
        for channel in ['Steam','Microsoft','Portable']:
            try:
                verify(channel,Path(tmp)/channel,key)
            except Exception as exc:
                failures.append((channel, str(exc)))
        if failures:
            raise AssertionError(failures)
