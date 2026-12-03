"""Release gate: verify actual anonymous delivery of the exact FFmpeg sources."""
import argparse
import json
from pathlib import Path
import tempfile
import time
from urllib.parse import urlsplit
from urllib.request import Request, HTTPRedirectHandler, ProxyHandler, build_opener
from verify_source_delivery import verify_delivery, FILES, CHECKSUMS, candidate

BASE='https://github.com/BauRP/SONOMOTION/releases/download/ffmpeg-corresponding-source-47092927403/'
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
    # This is delivery evidence, never a patent or redistribution approval.
    # Call only after verify_public() in this same invocation.
    if (result.get('public_access_verified') is not True
            or result.get('source_only_verified') is not True
            or result.get('public_release_cleared') is not False
            or result.get('public_source_base') != BASE
            or result.get('source_manifest_sha256') != candidate.SOURCE_PIN
            or result.get('binary_manifest_sha256') != candidate.BINARY_PIN):
        raise ValueError('Public source delivery has not been verified')
    binary_hash=result.get('ffmpeg_sha256')
    if not isinstance(binary_hash,str) or len(binary_hash)!=64 or any(c not in '0123456789abcdef' for c in binary_hash):
        raise ValueError('Missing exact FFmpeg binary identity')
    destination=Path(destination)
    # Never replace a previous receipt or create files in a portable payload
    # without a subsequent package-inventory verification.
    destination.mkdir(parents=True,exist_ok=False)
    notice=(
        'FFmpeg n8.1.4 - corresponding source / Соответствующие исходники\n'
        'FFmpeg is distributed separately under GPL version 3.\n'
        'Исходники FFmpeg и включённых компонентов доступны бесплатно:\n'
        'Corresponding source and included component sources are available without charge:\n'
        + BASE+'ffmpeg-source-evidence.zip\n\n'
        'Source manifest: '+BASE+'ffmpeg-source-manifest.json\n'
        'Binary manifest: '+BASE+'ffmpeg-binary-manifest.json\n'
        'Checksums: '+BASE+'SHA256SUMS.txt\n'
        'License: '+BASE+'FFmpeg-GPLv3.txt\n'
        'Build instructions: '+BASE+'README.md\n\n'
        'FFmpeg executable SHA-256: '+binary_hash+'\n'
        'Source manifest SHA-256: '+candidate.SOURCE_PIN+'\n'
        'Binary manifest SHA-256: '+candidate.BINARY_PIN+'\n\n'
        'Public source accessibility verified for this exact source package.\n'
        'This notice is not a patent license or authorization to distribute SONOMOTION.\n'
    )
    (destination/'FFmpeg-SOURCE.txt').write_text(notice,encoding='utf-8')
    (destination/'source-delivery-evidence.json').write_text(
        json.dumps(result,indent=2,sort_keys=True)+'\n',encoding='utf-8')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--receipt-dir',type=Path,help='New directory for verified source delivery notice and evidence')
    args=parser.parse_args()
    result=verify_public()
    if args.receipt_dir is not None:
        write_source_receipt(result,args.receipt_dir)
    print(json.dumps(result,indent=2,sort_keys=True))
