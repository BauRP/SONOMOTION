import io, json, os, pathlib, subprocess, sys, tempfile, urllib.request, urllib.error, zipfile
from test_engine_process import running_test_engine
ROOT = pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
    home=pathlib.Path(td); lib=home/'Визуализации'; lib.mkdir()
    payload=bytes(range(256))*4096
    with zipfile.ZipFile(lib/'range.mvpreset','w',compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('manifest.json',json.dumps(dict(version=1,id='range',name='Range',scene='layers',texts=[],images=[],layers=[],assets=['clip.mp4'])))
        z.writestr('clip.mp4',payload)
    with running_test_engine(ROOT,td) as base:
        def get(path,headers=None): return urllib.request.urlopen(urllib.request.Request(base+path,headers=headers or {}),timeout=10)
        with get('/api/presets') as r: assert any(x['id']=='range' for x in json.load(r)['presets'])
        # Every shipped JavaScript module must be available through the same
        # restricted loopback HTTP host used by the installed application.
        modules=sorted((ROOT/'web').glob('*.js'))
        assert any(p.name=='beam_title.js' for p in modules)
        for filename,kind in [('index.html','text/html'),('style.css','text/css')]+[(p.name,'text/javascript') for p in modules]:
            try:
                with get('/'+filename) as response:
                    assert response.headers.get_content_type()==kind, filename
                    assert response.read()==(ROOT/'web'/filename).read_bytes(), filename
            except urllib.error.HTTPError as exc:
                raise AssertionError(f'Shipped web file {filename} returned HTTP {exc.code}') from exc
        print('All shipped web modules and entry files served with exact bytes and MIME: PASS')
        with get('/asset/range/clip.mp4',{'Range':'bytes=0-15'}) as response:
            assert response.status==206 and response.headers.get_content_type()=='video/mp4' and response.read()==payload[:16]
        with get('/api/info') as r:
            info=json.load(r); token=info['token']; assert info['audioDecode'] is True and info['ffmpeg'] is True and info['ffmpegError']==''
        # Malformed credentials and request targets must receive HTTP errors,
        # not an unhandled handler exception and a dropped connection.
        import socket
        from urllib.parse import urlsplit
        address=urlsplit(base)
        def raw_status(method,target,credential=None):
            headers=f'{method} {target} HTTP/1.0\r\nHost: {address.netloc}\r\nContent-Length: 0\r\n'
            if credential is not None:
                headers+=f'X-MVS-Token: {credential}\r\n'
            with socket.create_connection((address.hostname,address.port),timeout=10) as client:
                client.sendall((headers+'\r\n').encode('latin-1'))
                with client.makefile('rb') as response:
                    line=response.readline()
                    assert line.startswith(b'HTTP/'), ('Missing HTTP response',method,target)
                    return int(line.split()[1])
        assert raw_status('POST','/api/playback/touch','é')==403
        assert raw_status('POST','/api/playback/touch','wrong')==403
        assert raw_status('POST','http://[invalid',token)==400
        assert raw_status('GET','http://[invalid')==400
        assert raw_status('POST','/api/playback/touch?id=missing',token)==200
        assert raw_status('GET','/api/info')==200
        assert info['previewVolume']==50, 'Fresh install must start at 50%'
        assert raw_status('POST','/api/preview-volume?volume=70','wrong')==403
        for value in ('-1','101','50.5','NaN','50&volume=60','50&other=1',''):
            assert raw_status('POST','/api/preview-volume?volume='+value,token)==400
        for value in (0,100,63):
            assert raw_status('POST','/api/preview-volume?volume='+str(value),token)==200
            with get('/api/info') as r: assert json.load(r)['previewVolume']==value
            assert json.loads((home/'.preview-volume.json').read_text())==value
        (home/'.preview-volume.json').write_text('false')
        with get('/api/info') as r: assert json.load(r)['previewVolume']==50
        assert raw_status('POST','/api/preview-volume?volume=50',token)==200
        print('Preview volume: safe default, bounds, token, persistence and corrupt-file fallback PASS')
        # A partial output-folder request cannot hold the export start lock.
        # A separate complete request must succeed while the first is stalled.
        chosen=home/'chosen-output'; chosen.mkdir()
        body=json.dumps({'path':str(chosen)}).encode()
        with socket.create_connection((address.hostname,address.port),timeout=5) as slow:
            slow.sendall((f'POST /api/output-folder HTTP/1.0\r\nHost: {address.netloc}\r\nX-MVS-Token: {token}\r\nContent-Length: {len(body)}\r\n\r\n').encode()+body[:1])
            request=urllib.request.Request(base+'/api/output-folder',data=body,headers={'X-MVS-Token':token})
            with urllib.request.urlopen(request,timeout=5) as response:
                assert pathlib.Path(json.load(response)['output']).resolve()==chosen.resolve()
            slow.shutdown(socket.SHUT_WR)
            with slow.makefile('rb') as response:
                assert response.readline().startswith(b'HTTP/1.0 400')
        print('Stalled settings upload does not block another request: PASS')
        for invalid_range in ('bytes='+'9'*5000+'-', 'bytes=-0', 'bytes=2-1', 'bytes=0-1,3-4'):
            try: get('/asset/range/clip.mp4',{'Range':invalid_range})
            except urllib.error.HTTPError as e:
                assert e.code==416 and e.headers['Content-Range']==f'bytes */{len(payload)}'
                e.close()
            else: raise AssertionError('Invalid resource byte range accepted')
        with get('/asset/range/clip.mp4',{'Range':'bytes=16-31'}) as response:
            assert response.status==206 and response.read()==payload[16:32]
        print('HTTP malformed token, request targets, bounded byte ranges and recovery: PASS')
        original=(lib/'range.mvpreset').read_bytes()
        def packet(id,name):
            b=io.BytesIO()
            with zipfile.ZipFile(b,'w') as z: z.writestr('manifest.json',json.dumps(dict(version=1,id=id,name=name,scene='layers',texts=[],images=[],layers=[],assets=[])))
            return b.getvalue()
        def upload(name,body):
            return urllib.request.urlopen(urllib.request.Request(base+'/api/import?name='+name,data=body,headers={'X-MVS-Token':token}),timeout=15)
        for name,body in [('00-duplicate.mvpreset',packet('range','Duplicate')),('zz-duplicate.mvpreset',packet('range','Duplicate')),('broken.mvpreset',b'not a zip'),('range.mvpreset',packet('other','Replacement'))]:
            try: upload(name,body)
            except urllib.error.HTTPError as e: assert e.code==400; e.close()
            else: raise AssertionError('Invalid import accepted: '+name)
        assert (lib/'range.mvpreset').read_bytes()==original
        assert not (lib/'00-duplicate.mvpreset').exists() and not (lib/'zz-duplicate.mvpreset').exists() and not (lib/'broken.mvpreset').exists()
        with upload('valid.mvpreset',packet('unique-import','Valid')) as r: assert any(x['id']=='unique-import' for x in json.load(r)['presets'])
        assert not list(lib.glob('*.pending'))
        with get('/api/presets') as r: before_scan=json.load(r)
        with get('/api/presets') as r: assert json.load(r)==before_scan
        # Actual resource corruption in a stored ZIP: manifest stays valid, CRC fails.
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_STORED) as z:
            z.writestr('manifest.json',json.dumps(dict(version=1,id='crc-test',name='CRC',scene='layers',texts=[],images=[],layers=[],assets=['bad.png'])))
            z.writestr('bad.png',b'UNIQUE_TEST_PAYLOAD')
        corrupt=buf.getvalue().replace(b'UNIQUE_TEST_PAYLOAD',b'BROKEN_TEST_PAYLOAD')
        try: upload('crc.mvpreset',corrupt)
        except urllib.error.HTTPError as e: assert e.code==400; e.close()
        else: raise AssertionError('Corrupt resource accepted')
        assert not (lib/'crc.mvpreset').exists()
        # Files copied directly into the watched folder obey the same CRC contract.
        external=lib/'external.mvpreset'
        external.write_bytes(corrupt)
        with get('/api/presets') as r: rejected=json.load(r)
        assert not any(x['id']=='crc-test' for x in rejected['presets'])
        assert any(x['file']==external.name for x in rejected['errors'])
        with get('/api/presets') as r: assert json.load(r)==rejected
        external.write_bytes(buf.getvalue())
        with get('/api/presets') as r: assert any(x['id']=='crc-test' for x in json.load(r)['presets'])
        external.unlink()
        # External duplicate names cannot displace an already accepted package.
        duplicate=lib/'00-external-duplicate.mvpreset'
        duplicate.write_bytes(packet('range','External duplicate'))
        with get('/api/presets') as r: catalog=json.load(r)
        assert next(x['name'] for x in catalog['presets'] if x['id']=='range')=='Range'
        assert any(x['file']==duplicate.name and 'ID' in x['error'] for x in catalog['errors'])
        duplicate.unlink()
        # Replacing an existing package in the library must refresh its manifest.
        with zipfile.ZipFile(lib/'valid.mvpreset','w') as z:
            z.writestr('manifest.json',json.dumps(dict(version=1,id='unique-import',name='Updated valid',scene='layers',texts=[],images=[],layers=[],assets=[])))
        with get('/api/presets') as r: assert any(x['id']=='unique-import' and x['name']=='Updated valid' for x in json.load(r)['presets'])
        (lib/'valid.mvpreset').unlink()
        with get('/api/presets') as r: assert not any(x['id']=='unique-import' for x in json.load(r)['presets'])
        with get('/api/presets') as r: assert any(x['id']=='range' and x['name']=='Range' for x in json.load(r)['presets'])
        with get('/api/presets') as r: revision=next(p['_revision'] for p in json.load(r)['presets'] if p['id']=='range')
        from urllib.parse import urlencode
        resource='/asset/range/clip.mp4?'+urlencode({'rev':revision})
        with get(resource,{'Range':'bytes=1024-2047'}) as r:
            assert r.status==206 and r.headers['Content-Range']==f'bytes 1024-2047/{len(payload)}' and r.read()==payload[1024:2048]
        with get('/asset/range/clip.mp4',{'Range':'bytes=-33'}) as r: assert r.status==206 and r.read()==payload[-33:]
        with get('/asset/range/clip.mp4') as r: assert r.status==200 and r.read()==payload
        try: get('/asset/range/clip.mp4',{'Range':f'bytes={len(payload)}-'})
        except urllib.error.HTTPError as e: assert e.code==416; e.close()
        else: raise AssertionError('Invalid range accepted')
        # Replace archive between range reads: old revision must never serve new bytes.
        with zipfile.ZipFile(lib/'range.mvpreset','w') as z:
            z.writestr('manifest.json',json.dumps(dict(version=1,id='range',name='Range updated',scene='layers',texts=[],images=[],layers=[],assets=['clip.mp4'])))
            z.writestr('clip.mp4',b'new-resource')
        try: get(resource)
        except urllib.error.HTTPError as e: assert e.code==409; e.close()
        else: raise AssertionError('Unvalidated replaced resource served')
        with get('/api/presets') as r: updated=next(p['_revision'] for p in json.load(r)['presets'] if p['id']=='range')
        assert updated!=revision
        try: get(resource)
        except urllib.error.HTTPError as e: assert e.code==409; e.close()
        else: raise AssertionError('Stale revision served new resource')
        with get('/asset/range/clip.mp4?'+urlencode({'rev':updated})) as r: assert r.read()==b'new-resource'
print('HTTP streaming, explicit and suffix ranges, invalid range: PASS')
