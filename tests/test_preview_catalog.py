"""Exercise the retirement of the optional catalog against real presets."""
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
    assert '23-chrome-dj-3d.mvpreset' not in names
    for name in names:
        shutil.copyfile(source/name,folder/name)
    index=folder/'catalog.txt'
    library=root/'stock'
    shutil.copytree(ROOT/'Визуализации',library)
    with patch.object(server,'HOME',root),patch.object(server,'LIB',library), \
         patch.object(sys,'frozen',True,create=True),patch.object(sys,'executable',str(root/'engine.exe')):
        def catalog():
            r=server.scan()
            assert not r['errors'],r['errors']
            return {m['id'] for m in r['presets']}
        stock=catalog()
        assert len(stock)==115,len(stock)
        assert stock==expected_catalog()
        assert stock|{'user-fixture'}==expected_catalog(True)
        index.write_text('\n'.join(names)+'\n',encoding='ascii')
        assert {Path(n).stem for n in names}==server.RETIRED_PREVIEWS-{'23-chrome-dj-3d'}
        for i,name in enumerate(names):
            shutil.copyfile(folder/name,library/f'copy-{i}.mvpreset')
        assert catalog()==stock
        with patch.object(sys,'argv',['engine.exe','--store-child']):
            assert catalog()==stock
        print('Original presets',len(stock),'retired copies hidden',len(names))
