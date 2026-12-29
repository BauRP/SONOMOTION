"""Exercise the same archived GLB path used by the desktop preset library."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import zipfile
import sys
from test_engine_process import running_test_engine

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from server import read_preset


def test_glb_layer():
    with TemporaryDirectory() as temp:
        folder = Path(temp)/'Визуализации'
        folder.mkdir()
        path = folder/'actor.mvpreset'
        glb = (root/'research/animation/hands/left.glb').read_bytes()

        def pack(**settings):
            layer = dict(type='model3d', asset='actor.glb', portrait={'yaw': 90})
            layer.update(settings)
            preset = dict(version=1, id='actor', name='Actor', scene='layers',
                          assets=['actor.glb'], layers=[layer])
            with zipfile.ZipFile(path,'w') as archive:
                archive.writestr('manifest.json', json.dumps(preset))
                archive.writestr('actor.glb', glb)

        for invalid in [dict(speed=-1),dict(clip=True),dict(asset='bad.glb'),
                        dict(portrait={'yaw':400}),dict(start='0')]:
            pack(**invalid)
            try:
                read_preset(path)
            except ValueError:
                continue
            raise AssertionError(invalid)
        pack()
        assert read_preset(path)['layers'][0]['type']=='model3d'
        with running_test_engine(root,temp) as base:
            with urlopen(base+'/api/presets',timeout=10) as response:
                assert any(p['id']=='actor' for p in json.load(response)['presets'])
            with urlopen(base+'/asset/actor/actor.glb',timeout=10) as response:
                assert response.headers.get_content_type()=='model/gltf-binary'
                assert response.read()==glb
    print('GLB archive, validation and local server PASS')


if __name__=='__main__':
    test_glb_layer()
