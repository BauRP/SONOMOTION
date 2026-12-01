"""Collect upstream notice files from the actual Windows build environment."""
import importlib.metadata as metadata
import json
import pathlib
import shutil
import sys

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

if __name__=='__main__': collect(sys.argv[1])
