import json, os, pathlib, subprocess, sys, tempfile, urllib.request, urllib.error, wave
ROOT=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
    home=pathlib.Path(td)
    source=home/'audio.wav'
    with wave.open(str(source),'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(b'\0\0'*24000)
    child=subprocess.Popen([sys.executable,str(ROOT/'server.py'),'--no-browser'],env={**os.environ,'SONOMOTION_HOME':td},stdout=subprocess.PIPE,text=True)
    try:
        base=child.stdout.readline().strip().rstrip('/')
        assert base.startswith('http://127.0.0.1:')
        token=json.load(urllib.request.urlopen(base+'/api/info',timeout=10))['token']
        def post(path,body=b''):
            return urllib.request.urlopen(urllib.request.Request(base+path,data=body,headers={'X-MVS-Token':token}),timeout=30)
        with post('/api/playback/prepare',source.read_bytes()) as response: meta=json.load(response)
        with urllib.request.urlopen(base+meta['url'],timeout=10) as response:
            full=response.read(); assert response.headers['Content-Type']=='audio/mpeg'
        assert len(full)>1000
        with urllib.request.urlopen(urllib.request.Request(base+meta['url'],headers={'Range':'bytes=100-199'}),timeout=10) as response:
            assert response.status==206 and response.read()==full[100:200]
        for headers,code in [({'Range':'bytes=99999999-'},416),({'Sec-Fetch-Site':'cross-site'},403)]:
            try: urllib.request.urlopen(urllib.request.Request(base+meta['url'],headers=headers),timeout=10)
            except urllib.error.HTTPError as e: assert e.code==code; e.close()
            else: raise AssertionError('Unexpected success')
        with post('/api/playback/touch?id='+meta['id']) as response: assert json.load(response)['ok']
        with post('/api/playback/release?id='+meta['id']) as response: assert json.load(response)['ok']
        try: urllib.request.urlopen(base+meta['url'],timeout=10)
        except urllib.error.HTTPError as e: assert e.code==404; e.close()
        else: raise AssertionError('Released resource accessible')
    finally:
        child.terminate(); child.wait(timeout=10)
print('Playback HTTP prepare, range, cross-origin denial, touch, release: PASS')
