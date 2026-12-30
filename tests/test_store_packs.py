"""No SDK, credentials or real purchases. Exercise both release layouts and HTTP."""
import base64
import http.server
import json
from pathlib import Path
import shutil
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
import urllib.request
import urllib.error
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server
from stores.prepare import prepare, check_base


def archive(path):
    with zipfile.ZipFile(path, 'w') as z:
        z.writestr('manifest.json', json.dumps(dict(id=path.stem, name=path.stem,
            version=1, scene='layers', assets=['test.png'], layers=[])))
        z.writestr('test.png', b'example')


def snapshot(catalog):
    return base64.b64encode(json.dumps(catalog).encode())


class StoreTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        lib = self.home / 'lib'
        lib.mkdir()
        archive(lib / 'free.mvpreset')
        patches = patch.multiple(server, LIB=lib, HOME=self.home, ROOT=self.home,
            PRESETS={}, PRESET_CACHE={}, PRESET_FAILURES={}, STORE_PUBLIC={},
            STORE_SNAPSHOT={'channel': None, 'packs': []})
        patches.start()
        self.addCleanup(patches.stop)
        self.folder = self.home / 'source' / 'winter'
        self.folder.mkdir(parents=True)
        self.pid = 'dlc-winter-first'
        for pid in (self.pid, 'dlc-winter-second'):
            archive(self.folder / (pid + '.mvpreset'))
        (self.folder / 'preview.mp4').write_bytes(b'0000ftyp1234')
        self.dst = self.home / 'stage'

    def config(self, channel):
        steam = channel == 'Steam'
        return dict(app='12345' if steam else 'Test.Example_1234567890123',
            packs=[dict(id='winter', name='Winter', product='23456' if steam else 'TEST12345678',
                        family='Test.Extra_1234567890123')])

    def test_pair(self):
        from stores.prepare_pair import prepare_pair
        configs = [dict(self.config(c), licenseService='https://licenses.example.invalid')
                   for c in ('Steam', 'Microsoft')]
        def run():
            prepare_pair(*configs, self.folder.parent, self.dst)
        configs[1]['packs'][0]['name'] = 'Summer'
        with self.assertRaisesRegex(ValueError, 'pack lists'):
            run()
        configs[1]['packs'][0]['name'] = 'Winter'
        configs[1]['licenseService'] = ''
        with self.assertRaisesRegex(ValueError, 'licenseService'):
            run()
        self.assertFalse(self.dst.exists())
        configs[1]['licenseService'] = configs[0]['licenseService']
        run()
        a, b = [json.loads((self.dst / c / 'catalog.json').read_text())
                for c in ('Steam', 'Microsoft')]
        self.assertEqual(a['releaseNumber'], b['releaseNumber'])
        first, second = a['packs'][0], b['packs'][0]
        self.assertEqual(set(first['files']), set(second['files']))
        self.assertNotEqual(first['keyId'], second['keyId'])
        self.assertTrue(first['preview'] and second['preview'])
        with self.assertRaises(FileExistsError):
            run()

    def check_channel(self, channel):
        self.assertEqual(['free'], [p['id'] for p in server.scan()['presets']])
        catalog = prepare(channel, self.config(channel), self.folder.parent, self.dst)
        self.assertEqual(catalog, json.loads((self.dst/'catalog.json').read_text(encoding='utf-8')))
        self.assertFalse(list(self.dst.glob('*.mvpreset')))
        with zipfile.ZipFile(self.dst/'store-previews.zip') as z:
            self.assertEqual(z.namelist(), ['winter.mp4'])
        pack = catalog['packs'][0]
        root = self.dst/'addons'/'winter'/'packs'/'winter'
        path = root/(self.pid+'.mvpreset')
        shutil.copyfile(path, server.LIB/'renamed.mvpreset')
        pack.update(owned=False, root=str(root))

        def check(status):
            server.sync_store(snapshot(catalog))
            self.assertEqual(server.STORE_PUBLIC['packs'][0]['status'], status)
            self.assertNotIn(str(root), str(server.STORE_PUBLIC))
            self.assertNotIn('files', str(server.STORE_PUBLIC))
            self.assertEqual(set(server.PRESETS), {'free', *pack['files']} if status=='installed' else {'free'})

        check('available')
        pack.update(owned=True, root=None)
        check('download')
        pack.update(root=str(root))
        check('installed')
        check('installed')
        pack.update(owned=False)
        check('available')
        self.assertNotIn(path, server.PRESET_CACHE)
        pack.update(owned=True)
        path.unlink()
        check('download')
        path.write_bytes(b'wrong')
        check('invalid')
        shutil.copyfile(self.folder/path.name, path)
        check('installed')
        with self.assertRaises(ValueError):
            server.sync_store(b'invalid')
        self.assertEqual(set(server.PRESETS), {'free'})

    def test_steam(self):
        self.check_channel('Steam')

    def test_microsoft(self):
        self.check_channel('Microsoft')

    def test_update_replaces_only_a_complete_matching_pack(self):
        import hashlib
        for channel in ('Steam', 'Microsoft'):
            with self.subTest(channel=channel):
                stage = self.home/channel
                catalog = prepare(channel, self.config(channel), self.folder.parent, stage)
                pack = catalog['packs'][0]
                root = stage/'addons'/'winter'/'packs'/'winter'
                pack.update(owned=True, root=str(root))
                def check(status):
                    server.sync_store(snapshot(catalog))
                    self.assertEqual(server.STORE_PUBLIC['packs'][0]['status'], status)
                    ids = set(pack['files']) if status == 'installed' else set()
                    self.assertEqual(set(server.PRESETS), {'free'} | ids)
                check('installed')
                first = root/(self.pid+'.mvpreset')
                old = first.read_bytes()
                previous = root/'dlc-winter-second.mvpreset'
                del pack['files'][previous.stem]
                with zipfile.ZipFile(first, 'a') as z:
                    z.writestr('updated.png', b'new')
                new = first.read_bytes()
                # New signed catalog with a removed scene still on disk.
                pack['files'][self.pid] = hashlib.sha256(new).hexdigest()
                check('invalid')
                previous.unlink()
                check('installed')
                first.write_bytes(old)
                check('invalid')
                first.write_bytes(new)
                check('installed')
                pack['owned'] = False
                check('available')

    def test_change_during_update(self):
        catalog = prepare('Steam', self.config('Steam'), self.folder.parent, self.dst)
        root = self.dst/'addons'/'winter'/'packs'/'winter'
        catalog['packs'][0].update(owned=True,root=str(root))
        original = server.read_preset
        def change_first(file, **kw):
            item = original(file, **kw)
            if item['id'].endswith('second'):
                (root/(self.pid+'.mvpreset')).write_bytes(b'changed')
            return item
        with patch.object(server,'read_preset',change_first):
            server.sync_store(snapshot(catalog))
        self.assertEqual(set(server.PRESETS), {'free'})
        self.assertEqual(server.STORE_PUBLIC['packs'][0]['status'],'invalid')

    def test_base_separation(self):
        check_base(server.LIB)
        shutil.copyfile(self.folder/(self.pid+'.mvpreset'), server.LIB/'other.mvpreset')
        with self.assertRaises(ValueError):
            check_base(server.LIB)

    def test_invalid_catalog(self):
        for change in (dict(id='../winter'), dict(product='12345'), dict(product='-3')):
            config = self.config('Steam')
            config['packs'][0].update(change)
            with self.assertRaises(ValueError):
                prepare('Steam', config, self.folder.parent, self.dst)
            self.assertFalse(self.dst.exists())

    def test_http(self):
        catalog = prepare('Steam', self.config('Steam'), self.folder.parent, self.dst)
        shutil.copy(self.dst/'store-previews.zip', self.home)
        pack = catalog['packs'][0]
        pack.update(owned=False, root=str(self.dst/'addons'/'winter'/'packs'/'winter'))
        server.sync_store(snapshot(catalog))
        with http.server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as httpd:
            thread = threading.Thread(target=httpd.serve_forever,daemon=True)
            thread.start()
            url = 'http://127.0.0.1:%d' % httpd.server_port
            def get(path, **headers):
                with urllib.request.urlopen(urllib.request.Request(url+path, headers=headers), timeout=4) as r:
                    return r.read()
            try:
                self.assertEqual(get('/api/store-preview/winter',Range='bytes=4-7'), b'ftyp')
                self.assertEqual(json.loads(get('/api/store'))['packs'][0]['status'], 'available')
                asset = '/asset/'+self.pid+'/test.png'
                with self.assertRaises(urllib.error.HTTPError):
                    get(asset)
                pack['owned'] = True
                req = urllib.request.Request(url+'/api/store', snapshot(catalog), {'X-MVS-Token':server.TOKEN})
                with self.assertRaises(urllib.error.HTTPError):
                    urllib.request.urlopen(req,timeout=4)
                self.assertNotIn(self.pid, server.PRESETS)
                server.sync_store(snapshot(catalog))
                self.assertEqual(get(asset), b'example')
                pack['owned'] = False
                server.sync_store(snapshot(catalog))
                with self.assertRaises(urllib.error.HTTPError):
                    get(asset)
            finally:
                httpd.shutdown()
                thread.join()


if __name__ == '__main__':
    unittest.main()
