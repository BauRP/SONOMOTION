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


# Persist only the two existing export settings. The JSON is local to HOME,
# independent of the temporary loopback port and never used to open paths.
with tempfile.TemporaryDirectory() as tmp:
    home=pathlib.Path(tmp)
    path=home/'.output-settings.json'
    with patch.object(server,'HOME',home):
        default={'aspect':'landscape','resolution':'1080'}
        assert server.load_output_settings()==default
        for aspect in ('landscape','portrait','square','social'):
            for resolution in ('720','1080'):
                settings={'aspect':aspect,'resolution':resolution}
                assert server.save_output_settings(settings)==settings
                assert server.load_output_settings()==settings
        last=path.read_bytes()
        for invalid in ({'aspect':'invalid','resolution':'720'},{'aspect':'portrait','resolution':'2160'},{'aspect':'portrait','resolution':720},{'aspect':'portrait','resolution':'720','path':'../music'},[]):
            try: server.save_output_settings(invalid)
            except ValueError: pass
            else: raise AssertionError('Invalid settings saved')
            assert path.read_bytes()==last
        with patch('server.os.replace',side_effect=OSError('write interrupted')):
            try: server.save_output_settings(default)
            except OSError: pass
            else: raise AssertionError('Interrupted save accepted')
        assert path.read_bytes()==last
        assert list(home.iterdir())==[path]
        for bad in (b'{',b'[]',b' '*1025,b'{"aspect":"invalid","resolution":"720"}'):
            path.write_bytes(bad)
            assert server.load_output_settings()==default
print('Output settings: all eight combinations, invalid input, atomic write failure and corrupt file recovery PASS')
with tempfile.TemporaryDirectory() as tmp:
    with patch.object(server,'HOME',pathlib.Path(tmp)):
        default=server.load_advanced_preferences()
        assert default['hardware']=='auto' and len(default['shortcuts'])==15
        saved={'hardware':'cpu','sound':True,'shortcuts':dict(default['shortcuts'],play='KeyP')}
        assert server.save_advanced_preferences(saved)==saved and server.load_advanced_preferences()==saved
        for invalid in (dict(saved,hardware='gpu'),dict(saved,shortcuts=dict(saved['shortcuts'],play=saved['shortcuts']['mute'])),dict(saved,sound='yes')):
            try: server.save_advanced_preferences(invalid)
            except ValueError: pass
            else: raise AssertionError('Invalid advanced preferences saved')
        assert server.load_advanced_preferences()==saved
        modern=dict(saved,hardware='auto',threads='quiet',webgl=True,encoder='h264_nvenc')
        server.save_advanced_preferences(modern)
        assert server.load_advanced_preferences()==modern
        for invalid in [dict(modern,webgl=1),dict(modern,encoder='invalid'),dict(modern,threads=50)]:
            try: server.save_advanced_preferences(invalid)
            except ValueError: pass
            else: raise AssertionError('Invalid device option')
        assert server.load_advanced_preferences()==modern
print('Advanced settings, device preferences and unique remappable shortcuts PASS')
