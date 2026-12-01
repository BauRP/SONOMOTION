import pathlib,sys,tempfile,json,zipfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import read_preset
base=dict(version=1,id='contract',name='Contract',scene='layers',texts=[{'id':'words','label':'Текст','type':'lyrics','maxLength':3000}],images=[],layers=[],assets=['a.ttf'],fonts={'a.ttf':'Test Font'})
with tempfile.TemporaryDirectory() as tmp:
    path=pathlib.Path(tmp)/'test.mvpreset'
    def put(m):
        with zipfile.ZipFile(path,'w') as z:
            z.writestr('manifest.json',json.dumps(m))
            z.writestr('a.ttf',b'not decoded in schema test')
        return read_preset(path)
    assert put(base)['id']=='contract'
    assert put({**base,'images':[{'id':'cover','label':'Фото'}],'layers':[{'type':'text','field':'words'},{'type':'image','field':'cover'}]})['id']=='contract'
    for patch in [
        {'layers':[{'type':'image','field':'words'}]},
        {'images':[{'id':'cover','label':'Фото'}],'layers':[{'type':'text','field':'cover'}]},
        {'layers':[{'type':'image','asset':'a.ttf'}]},
        {'layers':[{'type':'text','field':'words','portrait':{'type':'image'}}]},
        {'scene':'halo','layers':None},
    ]:
        try: put({**base,**patch})
        except ValueError: pass
        else: raise AssertionError('Invalid layer reference accepted: '+repr(patch))
    for patch in [{'version':True},{'version':1.0},{'assets':['a.ttf','a.ttf']},{'fonts':[]},{'fonts':{'missing.ttf':'Family'}},{'fonts':{'a.ttf':123}},{'fonts':{'a.ttf':''}},{'texts':[{'id':'words','label':'Words','type':'unknown'}]},{'texts':[{'id':'words','label':'Words','maxLength':-1}]},{'texts':[{'id':'words','label':'Words','maxLength':True}]}]:
        try: put({**base,**patch})
        except ValueError: pass
        else: raise AssertionError('Invalid contract accepted: '+repr(patch))
    with zipfile.ZipFile(path,'w') as z:
        z.writestr('manifest.json','{"version":1,"id":"first","id":"second","name":"Duplicate","scene":"layers","layers":[]}')
    try: read_preset(path)
    except ValueError as e: assert 'ключ' in str(e)
    else: raise AssertionError('Ambiguous manifest accepted')
print('Preset text, font, version and unique manifest contracts: PASS')

# Restart with a lexically earlier duplicate, then recover if the preferred
# package is removed. Only validated discovered files may win.
import server
from unittest.mock import patch
with tempfile.TemporaryDirectory() as tmp:
    home=pathlib.Path(tmp); lib=home/'library'; lib.mkdir()
    def packet(path,name):
        with zipfile.ZipFile(path,'w') as z:
            z.writestr('manifest.json',json.dumps(dict(version=1,id='same-id',name=name,scene='layers',layers=[])))
    def reset():
        server.PRESETS.clear();server.PRESET_CACHE.clear();server.PRESET_FAILURES.clear()
    with patch.object(server,'HOME',home),patch.object(server,'LIB',lib):
        reset()
        packet(lib/'zz-original.mvpreset','Original')
        assert server.scan()['presets'][0]['name']=='Original'
        packet(lib/'00-copy.mvpreset','Duplicate')
        assert server.scan()['presets'][0]['name']=='Original'
        reset()
        assert server.scan()['presets'][0]['name']=='Original'
        (lib/'zz-original.mvpreset').unlink()
        assert server.scan()['presets'][0]['name']=='Duplicate'
        reset()
        assert server.scan()['presets'][0]['name']=='Duplicate'
        (home/'.preset-preferences.json').write_text('{"same-id":"../outside.mvpreset"}')
        reset()
        assert server.scan()['presets'][0]['name']=='Duplicate'
        reset()
print('Preset identity survives restart and invalid preference safely falls back: PASS')
