"""Release gate: verify actual anonymous delivery of the exact FFmpeg sources."""
import argparse
import json
from pathlib import Path
import tempfile
import time
from urllib.parse import urlsplit
from urllib.request import Request, HTTPRedirectHandler, ProxyHandler, build_opener
from verify_source_delivery import verify_delivery, FILES, CHECKSUMS, candidate

BASE=candidate.PUBLIC_SOURCE_BASE
HOSTS=frozenset({'github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'})
LIMITS={'README.md':1024*1024,'FFmpeg-GPLv3.txt':1024*1024,
        'ffmpeg-source-manifest.json':2*1024*1024,'ffmpeg-binary-manifest.json':2*1024*1024,
        'ffmpeg-source-evidence.zip':512*1024*1024,CHECKSUMS:8192}


def check_url(url):
    parts=urlsplit(url)
    if (parts.scheme!='https' or parts.hostname not in HOSTS or parts.port not in (None,443)
            or parts.username is not None or parts.password is not None or parts.fragment):
        raise ValueError('Unexpected public source download destination')
    return url


class SourceRedirect(HTTPRedirectHandler):
    max_redirections=4
    max_repeats=2

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)


def download(name,root,opener):
    if name not in LIMITS:
        raise ValueError('Unexpected source filename')
    url=check_url(BASE+name)
    # No GitHub token, cookies, ambient proxy or authenticated handlers.
    req=Request(url,headers={'User-Agent':'SONOMOTION-source-verifier/1',
                             'Accept':'application/octet-stream','Accept-Encoding':'identity'})
    deadline=time.monotonic()+300
    with opener.open(req,timeout=30) as response:
        check_url(response.geturl())
        if response.status!=200:
            raise ValueError('Public download did not return HTTP 200')
        if response.headers.get('Content-Type','').lower().startswith('text/html'):
            raise ValueError('Received a login or HTML page, not an asset')
        length=response.headers.get('Content-Length')
        if length is not None and not 0<int(length)<=LIMITS[name]:
            raise ValueError('Invalid public asset size')
        total=0
        with (root/name).open('xb') as target:
            while True:
                if time.monotonic()>deadline:
                    raise TimeoutError('Public asset download deadline')
                chunk=response.read(1024*1024)
                if not chunk: break
                total+=len(chunk)
                if total>LIMITS[name]:
                    raise ValueError('Public asset exceeds size limit')
                target.write(chunk)
        if not total or (length is not None and total!=int(length)):
            raise ValueError('Incomplete public asset download')


def verify_public():
    opener=build_opener(ProxyHandler({}),SourceRedirect())
    with tempfile.TemporaryDirectory(prefix='sono-public-source-') as temp:
        root=Path(temp)
        for name in sorted(FILES|{CHECKSUMS}):
            download(name,root,opener)
        result=verify_delivery(root)
        result['public_access_verified']=True
        result['public_source_base']=BASE
        # Public accessibility is not patent clearance or release approval.
        assert result['public_release_cleared'] is False
        return result


def write_source_receipt(result, destination):
    # Call only after verify_public() in this same invocation.
    notice=candidate.render_public_source_notice(result)
    destination=Path(destination)
    destination.mkdir(parents=True,exist_ok=False)
    (destination/candidate.PUBLIC_SOURCE_NOTICE).write_text(notice,encoding='utf-8')
    (destination/candidate.PUBLIC_SOURCE_EVIDENCE).write_text(
        json.dumps(result,indent=2,sort_keys=True)+'\n',encoding='utf-8')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--receipt-dir',type=Path,help='New directory for verified source delivery notice and evidence')
    args=parser.parse_args()
    result=verify_public()
    if args.receipt_dir is not None:
        write_source_receipt(result,args.receipt_dir)
    print(json.dumps(result,indent=2,sort_keys=True))
