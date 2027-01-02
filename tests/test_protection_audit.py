"""Run release policy against staged output and damaged copies without a Windows SDK."""
import shutil
import tempfile
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from release_checks.audit_protection import audit, NATIVE

stage=ROOT/'build/protected'
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    internal=root/'_internal'
    web=internal/'web'
    stock=internal/'Визуализации'
    shutil.copytree(stage/'private/stock',stock)
    shutil.copytree(stage/'runtime/web',web,ignore=lambda folder,names:[
        name for name in names if name.endswith(('.webp','.jpg','.png','.jpeg')) and name!='sonomotion.png'])
    # Native names are mocked here. The Windows freeze test verifies the actual binaries.
    for name in NATIVE.values():
        (internal/(name+'.cp312-win_amd64.pyd')).write_bytes(b'fixture')
    audit(root)
    def reject(path,data):
        before=path.read_bytes() if path.exists() else None
        try:
            if data is None: path.unlink()
            else: path.write_bytes(data)
            try: audit(root)
            except ValueError: return
            raise AssertionError('Accepted '+str(path))
        finally:
            if before is None: path.unlink()
            else: path.write_bytes(before)
    reject(web/'raw.webp',b'image')
    reject(web/'engine.js',(ROOT/'web/engine.js').read_bytes())
    reject(web/'app.js.map',b'{}')
    reject(root/'rights.json',b'{}')
    reject(internal/'store_packs.cp312-win_amd64.pyd',None)
    reject(stock/'24-turbine-corridor.mvpreset',(ROOT/'Визуализации/24-turbine-corridor.mvpreset').read_bytes())
    print('Six negative release checks PASS')
