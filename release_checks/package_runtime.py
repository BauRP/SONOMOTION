"""Freeze only the staged modules. Reject fallback to Python bytecode."""
from pathlib import Path
import subprocess
import sys
from stage_runtime import ROOT, RUNTIME, PRIVATE, NATIVE


def package():
    import shutil
    public = PRIVATE/'public-web'
    shutil.copytree(RUNTIME/'web', public, ignore=lambda root,names:[
        name for name in names if name.lower().endswith(('.webp','.jpg','.jpeg','.png'))
        and name != 'sonomotion.png'])
    args = [sys.executable, '-m', 'PyInstaller', '--noconfirm', '--clean', '--onedir',
            '--name','SONOMOTION','--icon',str(ROOT/'desktop/sonomotion.ico'),
            '--distpath',str(ROOT/'dist'),'--workpath',str(PRIVATE/'freeze'),
            '--add-data',str(public)+';web','--add-data',str(PRIVATE/'stock')+';Визуализации',
            ]
    if '--probe' not in sys.argv:
        args.extend(['--add-binary',str(ROOT/'ffmpeg.exe')+';.',
                     '--add-data',str(ROOT/'ffmpeg-binary-manifest.json')+';.'])
    args.append('server.py')
    subprocess.run(args,cwd=RUNTIME,check=True)
    from PyInstaller.archive.readers import ZlibArchiveReader
    archive = ZlibArchiveReader(str(PRIVATE/'freeze/SONOMOTION/PYZ-00.pyz'))
    if set(archive.toc).intersection(NATIVE):
        raise RuntimeError('Python fallback for an application module')
    for module in NATIVE.values():
        files = list((ROOT/'dist/SONOMOTION/_internal').glob(module+'*.pyd'))
        if len(files)!=1 or module in archive.toc:
            raise RuntimeError('Unexpected packaging for '+module)
    subprocess.run([sys.executable,str(ROOT/'release_checks/audit_protection.py'),
                    str(ROOT/'dist/SONOMOTION')],check=True)


if __name__ == '__main__':
    package()
