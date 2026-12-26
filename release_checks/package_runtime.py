"""Freeze only the staged modules. Reject fallback to Python bytecode."""
from pathlib import Path
import subprocess
import sys
from stage_runtime import ROOT, RUNTIME, PRIVATE, NATIVE


def package():
    args = [sys.executable, '-m', 'PyInstaller', '--noconfirm', '--clean', '--onedir',
            '--name','SONOMOTION','--icon',str(ROOT/'desktop/sonomotion.ico'),
            '--distpath',str(ROOT/'dist'),'--workpath',str(PRIVATE/'freeze'),
            '--add-data','web;web','--add-data',str(ROOT/'Визуализации')+';Визуализации',
            ]
    if '--probe' not in sys.argv:
        args.extend(['--add-binary',str(ROOT/'ffmpeg.exe')+';.',
                     '--add-data',str(ROOT/'ffmpeg-binary-manifest.json')+';.'])
    args.append('server.py')
    subprocess.run(args,cwd=RUNTIME,check=True)
    from PyInstaller.archive.readers import ZlibArchiveReader
    archive = ZlibArchiveReader(str(PRIVATE/'freeze/SONOMOTION/PYZ-00.pyz'))
    for module in NATIVE.values():
        files = list((ROOT/'dist/SONOMOTION/_internal').glob(module+'*.pyd'))
        if len(files)!=1 or module in archive.toc:
            raise RuntimeError('Unexpected packaging for '+module)


if __name__ == '__main__':
    package()
