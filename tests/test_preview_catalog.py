"""Exercise the Windows personal build's optional catalog against real presets."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import shutil
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import server
from test_portable_startup import expected_catalog

with TemporaryDirectory() as tmp:
    root=Path(tmp)
    folder=root/'Preview3D'
    folder.mkdir()
    source=ROOT/'experimental'
    names=sorted(p.name for p in source.glob('*-3d.mvpreset'))
    assert len(names)>=18
    for name in names:
        shutil.copyfile(source/name,folder/name)
    index=folder/'catalog.txt'
    with patch.object(server,'HOME',root),patch.object(server,'LIB',ROOT/'Визуализации'), \
         patch.object(sys,'frozen',True,create=True),patch.object(sys,'executable',str(root/'engine.exe')):
        def catalog():
            r=server.scan()
            assert not r['errors'],r['errors']
            return {m['id'] for m in r['presets']}
        stock=catalog()
        assert len(stock)==84,len(stock)
        assert stock==expected_catalog()
        assert stock|{'user-fixture'}==expected_catalog(False,True)
        index.write_text('\n'.join(names)+'\n',encoding='ascii')
        previews={Path(n).stem for n in names}
        assert not stock.intersection(previews)
        assert catalog()==stock|previews==expected_catalog(True)
        assert catalog()|{'user-fixture'}==expected_catalog(True,True)
        with patch.object(sys,'argv',['engine.exe','--store-child']):
            assert catalog()==stock
        index.write_text('../escape-3d.mvpreset',encoding='ascii')
        assert server.scan()['errors'][0]['file']=='Preview3D'
        index.unlink()
        assert catalog()==stock
        print('Personal catalog:',len(stock),'stock +',len(previews),'3D, rescan, store isolation, invalid index and opt-out PASS')
