"""Disposable keys and simulated store responses. No network access or real purchases."""
import base64
import hashlib
import http.server
import io
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import threading
import unittest
import urllib.request
import zipfile
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from protected_content import CHUNK, Archive
from stores.prepare import prepare
from stores.license_service import Licenses, AUDIENCE, CLIENT_AUDIENCE
from cryptography.exceptions import InvalidTag


def snapshot(catalog):
    return base64.b64encode(json.dumps(catalog).encode())


class AccessTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.lib = self.root/'lib'
        self.lib.mkdir()
        options = patch.multiple(server, HOME=self.root, LIB=self.lib, ROOT=self.root,
            PRESETS={}, PRESET_CACHE={}, PRESET_FAILURES={}, STORE_PUBLIC={},
            STORE_SNAPSHOT=dict(channel=None,packs=[]))
        options.start()
        self.addCleanup(options.stop)
        self.pid = 'dlc-aurora-night'
        self.source = self.root/'src'/'aurora'
        self.source.mkdir(parents=True)
        self.blob = b'purchased-scene-content'+os.urandom(2*CHUNK+50)
        self.file = self.source/(self.pid+'.mvpreset')
        with zipfile.ZipFile(self.file,'w') as archive:
            archive.writestr('manifest.json',json.dumps(dict(version=1,id=self.pid,
                scene='layers',name='Night',layers=[],assets=['video.mp4'])))
            archive.writestr('video.mp4',self.blob)
        self.stage = self.root/'release'
        self.cfg = dict(app='123456',packs=[dict(id='aurora',name='Aurora',product='54321')],
                        licenseService='https://licenses.example.invalid')
        self.catalog = prepare('Steam',self.cfg,self.source.parent,self.stage,production=True)
        self.pack = self.catalog['packs'][0]
        self.id = self.pack['keyId']
        self.rights = json.loads((self.stage/'private/rights.json').read_text())
        self.key = self.rights[self.id]['key']
        self.folder = self.stage/'addons/aurora/packs/aurora'
        self.path = self.folder/self.file.name
        self.pack.update(owned=True,root=str(self.folder))

    def test_production_refuses_unconfigured_delivery(self):
        for service in [None,'http://licenses.example.invalid','https://x:y@licenses.example.invalid']:
            with self.assertRaises(ValueError):
                prepare('Steam',dict(self.cfg,licenseService=service),self.source.parent,
                        self.root/'other',production=True)

    def test_read_ranges_and_revoke(self):
        self.assertNotIn(self.blob[:22],self.path.read_bytes())
        self.assertNotIn(self.key,(self.stage/'catalog.json').read_text())
        self.assertFalse(zipfile.is_zipfile(self.path))
        server.sync_store(snapshot(self.catalog))
        self.assertEqual(server.STORE_PUBLIC['packs'][0]['status'],'activation')
        self.assertFalse(server.PRESETS)
        self.pack['key'] = self.key
        server.sync_store(snapshot(self.catalog))
        self.assertIn(self.pid,server.PRESETS)
        self.assertNotIn(self.key,json.dumps(server.STORE_PUBLIC))
        with http.server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as httpd:
            worker = threading.Thread(target=httpd.serve_forever,daemon=True)
            worker.start()
            url='http://127.0.0.1:%d/asset/%s/video.mp4'%(httpd.server_port,self.pid)
            try:
                for start,end in [(CHUNK-1000,CHUNK+4000),(0,11),(2*CHUNK,2*CHUNK+10)]:
                    req = urllib.request.Request(url,headers={'Range':f'bytes={start}-{end}'})
                    with urllib.request.urlopen(req,timeout=5) as result:
                        self.assertEqual(result.status,206)
                        self.assertEqual(result.read(),self.blob[start:end+1])
                self.pack['owned'] = False
                server.sync_store(snapshot(self.catalog))
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(url,timeout=5)
                self.assertEqual(error.exception.code,404)
            finally:
                httpd.shutdown()
                worker.join()
        self.assertFalse(server.PRESETS)
        self.assertFalse(list(self.stage.rglob('*.mp4')))
        self.assertNotIn('_secret',server.STORE_SNAPSHOT['packs'][0])

    def test_wrong_account_or_key_and_corruption(self):
        self.pack['key'] = base64.b64encode(os.urandom(32)).decode()
        with self.assertRaises(ValueError):
            server.sync_store(snapshot(self.catalog))
        self.assertFalse(server.PRESETS)
        with self.path.open('rb') as f, Archive(f,base64.b64decode(self.key),'other') as stream:
            with self.assertRaises(InvalidTag):
                stream.read(12)
        data = bytearray(self.path.read_bytes())
        data[CHUNK+123] ^= 1
        self.path.write_bytes(data)
        self.pack['key'] = self.key
        self.pack['files'][self.pid] = hashlib.sha256(data).hexdigest()
        server.sync_store(snapshot(self.catalog))
        self.assertEqual(server.STORE_PUBLIC['packs'][0]['status'],'invalid')
        self.assertFalse(server.PRESETS)

    def test_signed_encrypted_pack(self):
        from stores.seal import seal
        from cryptography.hazmat.primitives.asymmetric import rsa
        shutil.move(self.stage/'catalog.json',self.stage/'private/catalog.json')
        for name in ['SONOMOTION-engine.exe','_internal/web/index.html','_internal/web/app.js',
                     '_internal/web/engine.js','_internal/web/style.css','_internal/ffmpeg.exe',
                     'SonoSteam.dll','steam_api64.dll']:
            dest=self.stage/'main'/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(b'fixture')
        seal(self.stage,rsa.generate_private_key(public_exponent=65537,key_size=3072))
        envelope = json.loads((self.stage/'private/sealed.json').read_text())
        signed = base64.b64decode(envelope['payload']).decode()
        self.assertNotIn(self.key,signed)
        self.assertIn(self.id,signed)
        self.assertEqual(json.loads(signed)['releaseNumber'],self.catalog['releaseNumber'])

    def test_steam_service(self):
        calls = []
        allowed = set()
        def send(url):
            from urllib.parse import parse_qs,urlsplit
            fields=parse_qs(urlsplit(url).query)
            calls.append(fields['appid'][0])
            if 'AuthenticateUserTicket' in url:
                self.assertEqual(fields['identity'],['sonomotion-dlc'])
                return {'response':{'params':{'steamid':'12345','result':'OK'}}}
            return {'appownership':{'ownsapp':fields['appid'][0] in allowed}}
        service = Licenses(self.rights,{'STEAM_PUBLISHER_KEY':'test'},send)
        data = dict(channel='Steam',keyId=self.id,proof='aabb',owned=True,product='123456')
        for missing in ['123456','54321']:
            allowed = {'123456','54321'}-{missing}
            with self.assertRaises(PermissionError):
                service.authorize('/v1/grant',data)
        allowed.add('54321')
        self.assertEqual(service.authorize('/v1/grant',data),{'key':self.key})
        self.assertEqual(calls[-3:],['123456','123456','54321'])
        with self.assertRaises(PermissionError):
            service.authorize('/v1/grant',dict(data,channel='Microsoft'))

    def test_microsoft_service(self):
        product = 'TEST12345678'
        self.rights[self.id].update(channel='Microsoft',product=product)
        items = []
        def send(url,**kwargs):
            if 'form' in kwargs:
                return dict(access_token=kwargs['form']['resource'],expires_in=3600)
            self.assertEqual(kwargs['token'],AUDIENCE)
            self.assertEqual(kwargs['body']['validityType'],'Valid')
            return dict(items=items)
        service = Licenses(self.rights,dict(MS_TENANT_ID='tenant',MS_CLIENT_ID='id',MS_CLIENT_SECRET='secret'),send)
        data=dict(channel='Microsoft',keyId=self.id,proof='opaque')
        self.assertEqual(service.authorize('/v1/collections-token',data),dict(token=CLIENT_AUDIENCE))
        for item in [dict(productId=product,status='Revoked'),dict(productId='other',status='Active')]:
            items.append(item)
            with self.assertRaises(PermissionError):
                service.authorize('/v1/grant',data)
        items.append(dict(productId=product,status='Active'))
        self.assertEqual(service.authorize('/v1/grant',data),dict(key=self.key))

    def test_outage_is_not_revocation(self):
        self.rights[self.id].update(channel='Microsoft',product='TEST12345678')
        page = {}
        service = Licenses(self.rights,{},lambda *a,**k: page)
        service.token=lambda resource:'example'
        def status(raw):
            env={'wsgi.url_scheme':'https','CONTENT_TYPE':'application/json','CONTENT_LENGTH':str(len(raw)),
                 'REQUEST_METHOD':'POST','PATH_INFO':'/v1/grant','wsgi.input':io.BytesIO(raw)}
            result=[]
            self.assertEqual(service(env,lambda code,h:result.append(code)),[b'{}'])
            return result[0][:3]
        raw=json.dumps(dict(channel='Microsoft',proof='example',keyId=self.id)).encode()
        self.assertEqual(status(raw),'503')
        page.update(items=[{}])
        self.assertEqual(status(raw),'503')
        page.update(items=[],continuationToken='loop')
        self.assertEqual(status(raw),'503')
        page.clear()
        page.update(items=[dict(productId='TEST12345678',status='Revoked')])
        self.assertEqual(status(raw),'403')
        self.assertEqual(status(b'{"channel":"Microsoft","channel":"Steam"}'),'400')
        self.assertEqual(status(b'not json'),'400')

    def test_bound_requests(self):
        service=Licenses(self.rights,{},lambda *args,**kw:self.fail("unexpected network"))
        for identity in ([],None,'wrong',self.id.upper()):
            with self.assertRaises(PermissionError):
                service.authorize('/v1/grant',dict(channel='Steam',keyId=identity,proof='aabb'))
        with self.assertRaises(PermissionError):
            service.authorize('/v1/grant',dict(channel='Steam',keyId=self.id,proof='a'*16385))
        for _ in range(32): self.assertTrue(service.slots.acquire(False))
        body=b'{}'
        env={'wsgi.url_scheme':'https','CONTENT_TYPE':'application/json','CONTENT_LENGTH':'2',
             'REQUEST_METHOD':'POST','PATH_INFO':'/v1/grant','wsgi.input':io.BytesIO(body)}
        status=[]
        self.assertEqual(service(env,lambda code,h:status.append(code)),[body])
        self.assertEqual(status,['503 Service Unavailable'])
        for _ in range(32): service.slots.release()

    def test_service_errors_do_not_disclose_keys(self):
        def fail(url):
            raise OSError('secret')
        service=Licenses(self.rights,{'STEAM_PUBLISHER_KEY':'secret'},fail)
        raw=json.dumps(dict(channel='Steam',proof='aabb',keyId=self.id)).encode()
        for scheme,expected in [('http','403'),('https','503')]:
            env={'wsgi.url_scheme':scheme,'CONTENT_TYPE':'application/json','CONTENT_LENGTH':str(len(raw)),
                 'REQUEST_METHOD':'POST','PATH_INFO':'/v1/grant','wsgi.input':io.BytesIO(raw)}
            result=[]
            body=service(env,lambda status,headers:result.append((status,dict(headers))))
            self.assertTrue(result[0][0].startswith(expected))
            self.assertEqual(result[0][1]['Cache-Control'],'no-store')
            self.assertEqual(body,[b'{}'])


if __name__=='__main__':
    unittest.main()
