import json, pathlib, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import sync_stock_presets, preset_digest

with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp); built=root/'built'; lib=root/'library'; built.mkdir(); lib.mkdir()
    ledger=root/'stock.json'
    a=built/'01.mvpreset'; b=built/'02.mvpreset'; c=built/'03.mvpreset'
    a.write_bytes(b'original 1'); b.write_bytes(b'original 2'); c.write_bytes(b'original 3')
    (lib/b.name).write_bytes(b'custom 2')
    (lib/c.name).write_bytes(c.read_bytes())
    sync_stock_presets(built,lib,ledger)
    assert (lib/a.name).read_bytes()==b'original 1'
    assert (lib/b.name).read_bytes()==b'custom 2'
    assert set(json.loads(ledger.read_text()))=={a.name,c.name}
    a.write_bytes(b'updated 1'); b.write_bytes(b'updated 2'); c.write_bytes(b'updated 3')
    (lib/c.name).write_bytes(b'user modified 3')
    sync_stock_presets(built,lib,ledger)
    assert (lib/a.name).read_bytes()==b'updated 1'
    assert (lib/b.name).read_bytes()==b'custom 2'
    assert (lib/c.name).read_bytes()==b'user modified 3'
    assert json.loads(ledger.read_text())=={a.name:preset_digest(a)}
    ledger.write_text('invalid json')
    a.write_bytes(b'newest 1')
    sync_stock_presets(built,lib,ledger)
    assert (lib/a.name).read_bytes()==b'updated 1'
    assert not list(lib.glob('*.pending'))
    sync_stock_presets(lib,lib,ledger)
print('Stock preset updates preserve modified and unknown packages: PASS')
