"""The WebView session gates both assets and the endpoint issuing write tokens."""
import os
from pathlib import Path
import secrets
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from test_engine_process import engine_process

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as home:
    secret = secrets.token_hex(32).upper()
    env = dict(os.environ, SONOMOTION_WEB_SESSION=secret, SONOMOTION_HOME=home)
    with engine_process([sys.executable,'server.py','--desktop-child'],env=env,cwd=root) as base:
        port = urllib.parse.urlsplit(base).port
        cookie = f'SonoSession{port}={secret}'
        for path in ['/','/engine.js','/api/info','/api/presets','/asset/invalid/art.webp']:
            for value in ['',cookie+'0',cookie.replace(str(port)+'=',str(port+1)+'=',1)]:
                req=urllib.request.Request(base.rstrip('/')+path,headers={'Cookie':value})
                try:
                    urllib.request.urlopen(req,timeout=10)
                except urllib.error.HTTPError as e:
                    assert e.code==403
                else:
                    raise AssertionError('Unexpected desktop access')
        with urllib.request.urlopen(urllib.request.Request(base.rstrip('/')+'/api/presets',
                headers={'Cookie':'other=1; '+cookie}),timeout=10) as r:
            assert r.status==200 and secret.encode() not in r.read()
print('Desktop session, stale cookies and resource isolation PASS')
