import json, pathlib, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import sync_stock_presets, preset_digest, read_preset, RetiredPresetError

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

# Updating stock packages must not replace a user file that appeared during
# the copy, or prevent startup when Windows reports a sharing violation.
from unittest.mock import patch
import server
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp); built=root/'built'; lib=root/'library'; built.mkdir(); lib.mkdir()
    ledger=root/'stock.json'
    a=built/'01.mvpreset'; b=built/'02.mvpreset'; c=built/'03.mvpreset'
    a.write_bytes(b'original 1'); b.write_bytes(b'original 2'); c.write_bytes(b'original 3')
    original_copy=server.shutil.copyfile
    def racing_copy(source,target):
        result=original_copy(source,target)
        if source==a: (lib/a.name).write_bytes(b'user arrived during copy')
        return result
    with patch('server.shutil.copyfile',side_effect=racing_copy):
        warnings=sync_stock_presets(built,lib,ledger)
    assert (lib/a.name).read_bytes()==b'user arrived during copy'
    assert any(w['file']==a.name for w in warnings)
    assert a.name not in json.loads(ledger.read_text())
    previous=preset_digest(b)
    b.write_bytes(b'updated 2'); c.write_bytes(b'updated 3')
    def locked_copy(source,target):
        if source==b: raise PermissionError('simulated sharing violation')
        return original_copy(source,target)
    with patch('server.shutil.copyfile',side_effect=locked_copy):
        warnings=sync_stock_presets(built,lib,ledger)
    assert (lib/b.name).read_bytes()==b'original 2'
    assert (lib/c.name).read_bytes()==b'updated 3'
    assert json.loads(ledger.read_text())[b.name]==previous
    assert any(w['file']==b.name for w in warnings)
    assert sync_stock_presets(built,lib,ledger)==[]
    assert (lib/b.name).read_bytes()==b'updated 2'
    # Recheck a known stock file after staging the replacement.
    b.write_bytes(b'new 2')
    def edited_copy(source,target):
        result=original_copy(source,target)
        if source==b: (lib/b.name).write_bytes(b'edited during update')
        return result
    with patch('server.shutil.copyfile',side_effect=edited_copy):
        warnings=sync_stock_presets(built,lib,ledger)
    assert (lib/b.name).read_bytes()==b'edited during update'
    assert b.name not in json.loads(ledger.read_text())
    assert any(w['file']==b.name for w in warnings)
    # Failure saving the ownership ledger is non-fatal and does not change data.
    with patch('server.os.replace',side_effect=PermissionError('locked ledger')):
        warnings=sync_stock_presets(built,lib,ledger)
    assert any(w['file']==ledger.name for w in warnings)
    assert (lib/a.name).read_bytes()==b'user arrived during copy'
    assert (lib/b.name).read_bytes()==b'edited during update'
    assert not list(lib.glob('*.pending')) and not list(root.glob('.stock-index-*.tmp'))
print('Stock startup: late user file, locked update, retry, concurrent edit and locked ledger PASS')

# Launching a clean source tree must seed stock packages without replacing edits.
with tempfile.TemporaryDirectory() as tmp:
    home = pathlib.Path(tmp)
    library = home / 'Визуализации'
    output = home / 'Готовые видео'
    with patch.multiple(server, ROOT=home, HOME=home, LIB=library, OUT=output, EXPORT_WORK=home/'.export-work'):
        server.init()
        stock = list(library.glob('*.mvpreset'))
        assert len(stock) == 115, 'Clean source startup did not install the stock presets'
        (library / '01-stage.mvpreset').write_bytes(b'user edit')
        missing = library / '02-sunset.mvpreset'
        expected = missing.read_bytes()
        missing.unlink()
        server.init()
        assert (library / '01-stage.mvpreset').read_bytes() == b'user edit'
        assert missing.read_bytes() == expected
        assert '01-stage.mvpreset' not in json.loads((home / '.stock-presets.json').read_text())
print('Clean source startup seeds all 115 presets and preserves existing edits: PASS')

# Retire unchanged installed stock, preserve user-edited bytes, reject retired manifest.
for key,scene in [('13-skull','skull'),('26-moon-drift','moonDrift'),('27-midnight-lyrics','midnightLyrics')]:
    with tempfile.TemporaryDirectory() as tmp:
        import zipfile
        root=pathlib.Path(tmp); built=root/'built'; lib=root/'library'; built.mkdir(); lib.mkdir()
        ledger=root/'stock.json'; retired=lib/(key+'.mvpreset')
        with zipfile.ZipFile(retired,'w') as z:
            z.writestr('manifest.json',json.dumps({'version':1,'id':key,'name':'Retired','scene':scene}))
        old=retired.read_bytes(); ledger.write_text(json.dumps({retired.name:preset_digest(retired)}))
        try: read_preset(retired)
        except RetiredPresetError: pass
        else: raise AssertionError('Accepted retired scene')
        assert sync_stock_presets(built,lib,ledger)==[] and not retired.exists()
        retired.write_bytes(old+b'custom'); ledger.write_text(json.dumps({retired.name:'0'*64}))
        assert sync_stock_presets(built,lib,ledger)==[] and retired.read_bytes()==old+b'custom'
print('Retired stock cleanup and rejection preserve modified user bytes: PASS')

# Stock package publication must not damage an existing generated archive.
import make_presets
import zipfile
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp); (root/'web').mkdir(); out=root/'out'; out.mkdir()
    asset=root/'web'/'art.webp'; asset.write_bytes(b'fixture asset')
    manifest={'id':'test','name':'Қазақша','assets':['art.webp']}
    target=out/'test.mvpreset'
    with patch.object(make_presets,'ROOT',root):
        make_presets.write_stock_package(out,manifest); original=target.read_bytes()
        with zipfile.ZipFile(target) as archive:
            assert json.loads(archive.read('manifest.json'))==manifest
            assert archive.read('art.webp')==b'fixture asset'
        make_presets.write_stock_package(out,manifest); assert target.read_bytes()==original
        asset.unlink()
        try: make_presets.write_stock_package(out,manifest)
        except FileNotFoundError: pass
        else: raise AssertionError('Missing asset accepted')
        assert target.read_bytes()==original and list(out.iterdir())==[target]
        asset.write_bytes(b'new asset')
        with patch('make_presets.os.replace',side_effect=PermissionError('locked destination')):
            try: make_presets.write_stock_package(out,manifest)
            except PermissionError: pass
            else: raise AssertionError('Locked destination accepted')
        assert target.read_bytes()==original and list(out.iterdir())==[target]
        make_presets.write_stock_package(out,manifest)
        with zipfile.ZipFile(target) as archive: assert archive.read('art.webp')==b'new asset'
        assert list(out.iterdir())==[target]
        legacy=root/'legacy.zip'
        with zipfile.ZipFile(legacy,'w') as archive:
            for filename,data in [('manifest.json',json.dumps(manifest,ensure_ascii=False,indent=2).encode('utf-8')),('art.webp',b'new asset')]:
                info=zipfile.ZipInfo(filename,date_time=(2026,1,1,0,0,0)); info.create_system=3; info.external_attr=0o100644<<16; info.compress_type=zipfile.ZIP_STORED
                archive.writestr(info,data)
        assert target.read_bytes()==legacy.read_bytes()
print('Stock archive atomic replacement: reproducibility, missing asset, locked target and successful retry PASS')
