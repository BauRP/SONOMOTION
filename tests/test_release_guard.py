"""Use only disposable test keys. No credentials or store access needed."""
import base64
import json
from pathlib import Path
import sys
import tempfile
import unittest
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release_guard import check_release
from stores.seal import inventory, seal


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.main = self.root/'main'
        self.work = self.root/'private'
        self.work.mkdir()
        self.file = self.root/'addons/winter/packs/winter/dlc-winter-one.mvpreset'
        self.file.parent.mkdir(parents=True)
        with zipfile.ZipFile(self.file, 'w') as archive:
            archive.writestr('manifest.json', b'original')
        for name in ['SONOMOTION-engine.exe','_internal/web/index.html','_internal/web/app.js',
                     '_internal/web/style.css','_internal/web/engine.js','_internal/ffmpeg.exe',
                     '_internal/web/extra.js','SonoSteam.dll','steam_api64.dll']:
            path = self.main/name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(b'original')
        self.app = self.main/'_internal/web/app.js'

    def test_leak(self):
        for name in ['AGENTS2.md','progress.MD','Architecture.md','source.map','source.pdb',
                     'server.py','key.pem','certificate.pfx','.env.production','steam_appid.txt']:
            with self.subTest(name=name):
                path = self.app.parent/name
                path.touch()
                with self.assertRaises(ValueError):
                    check_release(self.main)
                path.unlink()
        (self.main/'README.md').touch()
        check_release(self.main)

    def test_nested_documents(self):
        for archive_name in ('scene.mvpreset', 'store-previews.zip'):
            path = self.main/archive_name
            for name in ('folder/AGENTS2.md','ARCHITECTURE.MD','sub/Progress.md','code.js.map'):
                with zipfile.ZipFile(path, 'w') as z:
                    z.writestr(name, 'internal')
                with self.assertRaisesRegex(ValueError, 'Private file'):
                    check_release(self.main)
            path.unlink()

    def test_runtime(self):
        for channel in ['Steam','Microsoft']:
            self.app.write_bytes(b'original')
            before = inventory(self.main, channel)
            self.assertEqual('steam_api64.dll' in before, channel=='Steam')
            self.assertIn('_internal/web/extra.js', before)
            self.app.write_bytes(b'modified')
            self.assertNotEqual(before, inventory(self.main, channel))
        self.app.unlink()
        with self.assertRaises(FileNotFoundError):
            inventory(self.main,'Microsoft')

    def test_portable(self):
        from stores.seal import portable
        from cryptography.hazmat.primitives.asymmetric import rsa, padding
        from cryptography.hazmat.primitives import hashes
        from cryptography.exceptions import InvalidSignature
        m = self.main/'_internal/Визуализации/one.mvpreset'
        m.parent.mkdir()
        with zipfile.ZipFile(m,'w') as archive:
            archive.writestr('manifest.json',b'{}')
        path = self.work/'portable.json'
        portable(self.main,path)
        signed = json.loads(path.read_text())
        def field(k): return base64.b64decode(signed[k],validate=True)
        key = rsa.RSAPublicNumbers(int.from_bytes(field('exponent'),'big'),
                                   int.from_bytes(field('modulus'),'big')).public_key()
        payload=field('payload')
        key.verify(field('signature'),payload,padding.PKCS1v15(),hashes.SHA256())
        with self.assertRaises(InvalidSignature):
            key.verify(field('signature'),payload+b' ',padding.PKCS1v15(),hashes.SHA256())
        catalog=json.loads(payload)
        self.assertEqual(catalog['channel'],'Portable')
        self.assertEqual(catalog['runtime'],inventory(self.main,'Portable'))
        self.assertIn('_internal/Визуализации/one.mvpreset',catalog['runtime'])
        with zipfile.ZipFile(m,'a') as archive:
            archive.writestr('a.webp',b'changed')
        self.assertNotEqual(catalog['runtime'],inventory(self.main,'Portable'))

    def test_signature(self):
        from cryptography.hazmat.primitives.asymmetric import rsa, padding
        from cryptography.hazmat.primitives import hashes
        from cryptography.exceptions import InvalidSignature
        from stores.seal import fingerprint
        key = rsa.generate_private_key(public_exponent=65537,key_size=3072)
        pack = dict(id='winter',files={self.file.stem:fingerprint(self.file)})
        catalog = dict(channel='Steam',packs=[pack])
        (self.work/'catalog.json').write_text(json.dumps(catalog))
        seal(self.root,key)
        output = self.work/'sealed.json'
        blob = json.loads(output.read_text())
        self.assertEqual(set(blob),{'payload','signature','modulus','exponent'})
        def raw(field):
            return base64.b64decode(blob[field],validate=True)
        public = rsa.RSAPublicNumbers(int.from_bytes(raw('exponent'),'big'),
                                      int.from_bytes(raw('modulus'),'big')).public_key()
        self.assertEqual(public.public_numbers(), key.public_key().public_numbers())
        payload = raw('payload')
        public.verify(raw('signature'),payload,padding.PKCS1v15(),hashes.SHA256())
        self.assertEqual(json.loads(payload)['runtime'],inventory(self.main,'Steam'))
        for old in [b'winter',b'Steam',b'engine.js']:
            with self.assertRaises(InvalidSignature):
                public.verify(raw('signature'),payload.replace(old,b'changed'),padding.PKCS1v15(),hashes.SHA256())
        output.unlink()
        self.file.write_bytes(b'changed')
        with self.assertRaises(ValueError):
            seal(self.root,key)
        self.assertFalse(output.exists())


if __name__ == '__main__':
    unittest.main()
