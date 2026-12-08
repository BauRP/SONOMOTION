"""Build-time only: pinned OFL fonts, each checked against all three alphabets."""
import json, struct, urllib.request, urllib.parse, time
from http.client import IncompleteRead
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
WEB=Path(__file__).resolve().parent/'web'
SPEC=json.loads((WEB/'fonts.json').read_text(encoding='utf-8'))
REQUIRED=set(map(ord,'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘҒҚҢӨҰҮҺІәғқңөұүһі'))
def verify_glyphs(data):
    u16=lambda n:struct.unpack_from('>H',data,n)[0]
    u32=lambda n:struct.unpack_from('>I',data,n)[0]
    cmap=next(u32(i+8) for i in range(12,12+16*u16(4),16) if data[i:i+4]==b'cmap')
    tables=[]
    for i in range(u16(cmap+2)):
        p=cmap+4+i*8
        if u16(p)==0 or (u16(p)==3 and u16(p+2) in (1,10)):tables.append(cmap+u32(p+4))
    def mapped(cp,t):
        fmt=u16(t)
        if fmt==12:
            for i in range(u32(t+12)):
                a,b,g=struct.unpack_from('>III',data,t+16+12*i)
                if a<=cp<=b:return g+cp-a!=0
        if fmt==4:
            n=u16(t+6)//2
            end=t+14; start=end+2*n+2; delta=start+2*n; ro=delta+2*n
            for i in range(n):
                if u16(start+2*i)<=cp<=u16(end+2*i):
                    d=u16(delta+2*i); r=u16(ro+2*i)
                    if not r:return (cp+d)%65536!=0
                    g=u16(ro+2*i+r+2*(cp-u16(start+2*i)))
                    return bool(g and (g+d)%65536)
        return False
    missing=[chr(cp) for cp in REQUIRED if not any(mapped(cp,t) for t in tables)]
    if missing:raise ValueError('Missing glyphs: '+''.join(sorted(missing)))
MAX_DOWNLOAD=16*1024*1024

def verify_license(data):
    if b'SIL OPEN FONT LICENSE' not in data.upper():
        raise ValueError('Missing OFL notice')

def get(path, validate):
    url='https://raw.githubusercontent.com/google/fonts/'+SPEC['revision']+'/'+urllib.parse.quote(path,safe='/')
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url,timeout=30) as r:
                length=r.headers.get('Content-Length')
                if length is not None and not 0<int(length)<=MAX_DOWNLOAD:
                    raise ValueError('Invalid font download length')
                data=r.read(MAX_DOWNLOAD+1)
                if not data or len(data)>MAX_DOWNLOAD or (length is not None and len(data)!=int(length)):
                    raise ValueError('Incomplete or oversized font download')
            validate(data)
            return data
        except (OSError,IncompleteRead,ValueError,struct.error,StopIteration) as exc:
            if attempt==2: raise ValueError('Could not prepare font resource: '+path) from exc
            time.sleep(attempt+1)
def main(ids=None):
    selected=[f for f in SPEC['fonts'] if not ids or f['id'] in ids]
    if ids and set(ids)!={f['id'] for f in selected}:raise ValueError('Unknown font identifier')
    out=WEB/'fonts';out.mkdir(exist_ok=True)
    def prepare(font):
        data=get(font['path'],verify_glyphs)
        notice=get(font['license'],verify_license)
        (out/(font['id']+'.ttf')).write_bytes(data)
        (out/(font['id']+'-OFL.txt')).write_bytes(notice)
    with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(prepare,selected))
    print('Verified bundled fonts:',len(selected), 'plus embedded Bad Script')
if __name__=='__main__':
    import sys
    main(sys.argv[1:] or None)
