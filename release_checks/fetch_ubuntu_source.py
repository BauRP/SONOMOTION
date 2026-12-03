"""Retrieve an exact retired Ubuntu source upload, never a substitute version."""
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

API = 'https://api.launchpad.net/1.0/ubuntu/+archive/primary'
HOSTS = {'api.launchpad.net', 'launchpad.net', 'launchpadlibrarian.net',
         'launchpadcontent.net', 'archive.ubuntu.com', 'security.ubuntu.com',
         'snapshot.ubuntu.com', 'ppa.launchpadcontent.net'}

def allowed(url):
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != 'https' or parsed.hostname not in HOSTS or parsed.username or parsed.password:
        raise ValueError('Unexpected Ubuntu source URL: ' + url)
    return url

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, allowed(newurl))

opener = urllib.request.build_opener(Redirect())

def get_json(url):
    with opener.open(allowed(url), timeout=60) as response:
        return json.load(response)

def download(url, path):
    with opener.open(allowed(url), timeout=120) as response, path.open('wb') as stream:
        shutil.copyfileobj(response, stream, 1024*1024)

def inspect_dsc(path, package, version):
    lines = path.read_text(encoding='utf-8').splitlines()
    if 'Source: '+package not in lines or 'Version: '+version not in lines:
        raise ValueError('Source descriptor identity mismatch')
    start = lines.index('Checksums-Sha256:')+1
    files = {}
    for line in lines[start:]:
        if not line.startswith(' '):
            break
        sha, size, name = line.split()
        if not re.fullmatch(r'[0-9a-f]{64}', sha) or not re.fullmatch(r'[A-Za-z0-9.+~_-]+', name):
            raise ValueError('Invalid source archive entry')
        if name in files or int(size) <= 0:
            raise ValueError('Invalid source archive size or duplicate name')
        files[name] = (sha, int(size))
    if not files:
        raise ValueError('No source archive checksums')
    return files

def check_files(directory, files):
    for name,(sha,size) in files.items():
        path = directory/name
        with path.open('rb') as stream:
            actual = hashlib.file_digest(stream,'sha256').hexdigest()
        if path.stat().st_size != size or actual != sha:
            raise ValueError('Source archive mismatch: '+name)

def retrieve(package, version, destination):
    # Prefer the signed APT index when the exact version still exists.
    stem = package+'_'+version.split(':')[-1]
    with tempfile.TemporaryDirectory(dir=destination) as tmp:
        root = pathlib.Path(tmp)
        result = subprocess.run(['apt-get','source','--download-only','--only-source',
                                 package+'='+version],cwd=root)
        if result.returncode == 0:
            descriptor = root/(stem+'.dsc')
            files = inspect_dsc(descriptor,package,version)
            check_files(root,files)
            provenance = {'method':'signed-apt-index','package':package,'version':version}
        else:
            # Superseded and deleted uploads are absent from current APT indexes.
            # Obtain the exact historical publication via Canonical's public API.
            matches = []
            for status in ('Published','Superseded','Deleted','Obsolete'):
                query = urllib.parse.urlencode({'ws.op':'getPublishedSources',
                         'source_name':package,'version':version,'exact_match':'true',
                         'status':status,'ws.size':100})
                try:
                    entries = get_json(API+'?'+query)['entries']
                except (OSError, ValueError, KeyError) as exc:
                    print('Launchpad publication query:', status, str(exc), flush=True)
                    continue
                matches.extend(e for e in entries if e.get('source_package_name')==package
                               and e.get('source_package_version')==version)
            if not matches:
                raise RuntimeError('No exact archived Ubuntu source publication: '+package+'='+version)
            descriptor = root/(stem+'.dsc')
            errors=[]
            for publication in matches:
                try:
                    link = publication['self_link']
                    urls = get_json(link+'?ws.op=sourceFileUrls')
                    if not isinstance(urls,list):
                        raise ValueError('Unexpected sourceFileUrls response')
                    by_name = {pathlib.PurePosixPath(urllib.parse.unquote(urllib.parse.urlsplit(u).path)).name: u for u in urls}
                    download(by_name[descriptor.name],descriptor)
                    files = inspect_dsc(descriptor,package,version)
                    for name in files:
                        download(by_name[name],root/name)
                    check_files(root,files)
                    provenance = {'method':'canonical-launchpad-https-and-descriptor-sha256',
                                  'package':package,'version':version,'publication':publication,
                                  'source_urls':urls,'descriptor_signature_verified':False}
                    break
                except (OSError,ValueError,KeyError,TypeError) as exc:
                    errors.append(str(exc))
            else:
                raise RuntimeError('Archived exact source unavailable: '+package+'='+version+' '+str(errors))
        for name in [descriptor.name,*files]:
            path = destination/name
            if path.exists():
                with path.open('rb') as a,(root/name).open('rb') as b:
                    if hashlib.file_digest(a,'sha256').digest()!=hashlib.file_digest(b,'sha256').digest():
                        raise ValueError('Conflicting source archive: '+name)
            else:
                shutil.copyfile(root/name,path)
        (destination/(stem+'.provenance.json')).write_text(json.dumps(provenance,indent=2)+'\n',encoding='utf-8')
        print('Exact source verified:',package,version,provenance['method'],flush=True)

if __name__ == '__main__':
    retrieve(sys.argv[1],sys.argv[2],pathlib.Path(sys.argv[3]).resolve())
