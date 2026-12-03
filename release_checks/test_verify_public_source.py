"""No network required: exercise the release download gate."""
from pathlib import Path
import io
import tempfile
from unittest.mock import patch
import verify_public_source as v

def reject(fn):
    try: fn()
    except (ValueError,OSError): return
    raise AssertionError('Invalid public download accepted')

for url in ('http://github.com/file','https://github.com.evil.invalid/x',
            'https://user@github.com/x','https://github.com:444/x',
            'https://github.com/x#fragment','file:///etc/passwd'):
    reject(lambda:v.check_url(url))
assert v.check_url('https://release-assets.githubusercontent.com/x?sig=example')
class Response(io.BytesIO):
    def __init__(self,data=b'valid source',url='https://release-assets.githubusercontent.com/test',
                 headers=None,status=200):
        super().__init__(data);self.url=url;self.status=status
        self.headers=headers if headers is not None else {'Content-Length':str(len(data))}
    def geturl(self): return self.url

class Opener:
    def __init__(self,response): self.response=response
    def open(self,req,timeout):
        assert req.full_url==v.BASE+'README.md' and timeout==30
        assert all(k.lower() not in ('authorization','cookie','proxy-authorization') for k,_ in req.header_items())
        return self.response

with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    v.download('README.md',root,Opener(Response()))
    assert (root/'README.md').read_bytes()==b'valid source'
    (root/'README.md').unlink()
    for response in (Response(status=206),Response(url='https://example.org/file'),
                     Response(headers={'Content-Type':'text/html'}),
                     Response(headers={'Content-Length':'99999999'}),
                     Response(headers={'Content-Length':'20'}),Response(data=b'')):
        reject(lambda:v.download('README.md',root,Opener(response)))
        (root/'README.md').unlink(missing_ok=True)
    with patch.dict(v.LIMITS,{'README.md':4}):
        reject(lambda:v.download('README.md',root,Opener(Response(headers={}))))
    reject(lambda:v.download('ffmpeg.exe',root,Opener(Response())))
# The real verifier runs only after all six anonymous downloads complete.
def fake_download(name,root,opener):
    (root/name).write_text(name)
def fake_verify(root):
    assert {p.name for p in root.iterdir()}==v.FILES|{v.CHECKSUMS}
    return {'source_only_verified':True,'public_access_verified':False,'public_release_cleared':False}
with patch.object(v,'download',fake_download),patch.object(v,'verify_delivery',fake_verify):
    result=v.verify_public()
    assert result['public_access_verified'] and not result['public_release_cleared']
print('Anonymous source delivery: destination, response, size, credentials and full-list gates PASS')

# A receipt must not be produced for an internal draft or a different FFmpeg.
with tempfile.TemporaryDirectory() as temp:
    root=Path(temp)
    good={'source_only_verified':True,'public_access_verified':True,
          'public_release_cleared':False,'public_source_base':v.BASE,
          'source_manifest_sha256':v.candidate.SOURCE_PIN,
          'binary_manifest_sha256':v.candidate.BINARY_PIN,'ffmpeg_sha256':'a'*64}
    for key,value in [('public_access_verified',False),('source_only_verified',False),
                      ('public_release_cleared',True),('public_source_base','https://example.org/'),
                      ('source_manifest_sha256','0'*64),('binary_manifest_sha256','0'*64),
                      ('ffmpeg_sha256','bad')]:
        target=root/'rejected'
        reject(lambda:v.write_source_receipt({**good,key:value},target))
        assert not target.exists()
    target=root/'verified'
    v.write_source_receipt(good,target)
    assert {p.name for p in target.iterdir()}=={'FFmpeg-SOURCE.txt','source-delivery-evidence.json'}
    notice=(target/'FFmpeg-SOURCE.txt').read_text(encoding='utf-8')
    assert v.BASE+'ffmpeg-source-evidence.zip' in notice
    assert v.candidate.SOURCE_PIN in notice and v.candidate.BINARY_PIN in notice and 'a'*64 in notice
    import json
    assert json.loads((target/'source-delivery-evidence.json').read_text())==good
    reject(lambda:v.write_source_receipt(good,target))
print('Verified source receipt: rejected false or mismatched evidence, exact links and hashes, no overwrite PASS')
