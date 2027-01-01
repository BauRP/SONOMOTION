import zipfile
import argparse, ast, hashlib, json, pathlib, re, struct, subprocess, xml.etree.ElementTree as ET, yaml
from io import BytesIO
from PIL import Image

# NTFS/Win32 cannot materialize these names, even when Git on Linux can.
WINDOWS_DEVICE=re.compile(r'(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])',re.IGNORECASE)
def check_windows_component(part):
    stem=part.split('.',1)[0].rstrip(' ')
    if (not part or part[-1] in ' .' or any(ord(c)<32 or c in '<>:"\\|?*' for c in part)
            or WINDOWS_DEVICE.fullmatch(stem)):
        raise ValueError(f'Windows-incompatible path component: {part}')

def check_preset(b,path):
    with zipfile.ZipFile(BytesIO(b)) as z:
        names=z.namelist()
        if (len(names)>191 or len(set(names))!=len(names) or 'manifest.json' not in names
                or sum(i.file_size for i in z.infolist())>128*1024*1024):
            raise ValueError(f'Invalid preset archive: {path}')
        m=json.loads(z.read('manifest.json').decode('utf-8'))
        assets=m.get('assets')
        if (m.get('id')!=path.stem or not isinstance(assets,list) or len(assets)!=len(names)-1
                or set(assets)!=set(names)-{'manifest.json'}):
            raise ValueError(f'Invalid preset manifest: {path}')
        for asset in assets:
            for part in asset.split('/'):
                check_windows_component(part)
            data=z.read(asset)
            if asset.endswith('.glb'):
                check_motion_glb(data,asset)
            elif asset.endswith('.webp'):
                with Image.open(BytesIO(data)) as image:
                    if image.format!='WEBP':
                        raise ValueError(f'Invalid preset image: {asset}')
                    image.load()
            else:
                raise ValueError(f'Unsupported preset asset: {asset}')


def check_motion_glb(b,name):
    # GLB 2.0: binary container, one JSON chunk and optional BIN chunk.
    def require(condition):
        if not condition:
            raise ValueError(f'Invalid motion GLB: {name}')
    require(len(b)>=20)
    magic,version,length=struct.unpack_from('<4sII',b)
    require(magic==b'glTF' and version==2 and length==len(b))
    offset=12
    chunks=[]
    while offset<len(b):
        require(offset+8<=len(b))
        size,kind=struct.unpack_from('<I4s',b,offset)
        offset+=8
        require(size%4==0 and offset+size<=len(b))
        chunks.append((kind,b[offset:offset+size]))
        offset+=size
    require(1<=len(chunks)<=2 and chunks[0][0]==b'JSON' and (len(chunks)==1 or chunks[1][0]==b'BIN\x00'))
    try:
        model=json.loads(chunks[0][1].decode('utf-8'))
    except (UnicodeDecodeError,ValueError) as exc:
        raise ValueError(f'Invalid motion GLB: {name}') from exc
    require(isinstance(model,dict) and isinstance(model.get('asset'),dict) and model['asset'].get('version')=='2.0')
    if name in ('research/animation/hands/left.glb','research/animation/hands/right.glb'):
        skins=model.get('skins')
        require(isinstance(skins,list) and len(skins)==1 and isinstance(skins[0],dict))
        require(isinstance(skins[0].get('joints'),list) and len(skins[0]['joints'])==25)
        require(isinstance(model.get('meshes'),list) and bool(model['meshes']))
    else:
        require(isinstance(model.get('animations'),list) and bool(model['animations']))
    buffers=model.get('buffers',[])
    require(isinstance(buffers,list) and len(buffers)<=1)
    if buffers:
        require(len(chunks)==2 and isinstance(buffers[0],dict) and 'uri' not in buffers[0])
        size=buffers[0].get('byteLength')
        require(type(size) is int and 0<=len(chunks[1][1])-size<=3 and size>=0)
    else:
        require(len(chunks)==1)

# Only reference clips from the two approved Pose2Sim sessions are binary MP4.
# D05 separately decodes every frame; the general inventory verifies identity
# and the container envelope without treating video as UTF-8 source code.
POSE2SIM_ROOT=pathlib.PurePosixPath('references/human-animation/pose2sim')
def check_reference_mp4(b,name,tracked):
    path=pathlib.PurePosixPath(name)
    def require(condition):
        if not condition:
            raise ValueError(f'Invalid reference MP4: {name}')
    require(path.parent in (POSE2SIM_ROOT,POSE2SIM_ROOT/'multi-person')
            and re.fullmatch(r'cam0[1-4]\.mp4',path.name))
    manifest=pathlib.Path(path.parent/'manifest.json')
    require(manifest.as_posix() in tracked and manifest.is_file()
            and not any(part.is_symlink() for part in (manifest,*manifest.parents)))
    clips=json.loads(manifest.read_text(encoding='utf-8')).get('clips',[])
    matches=[clip for clip in clips if isinstance(clip,dict) and clip.get('path')==path.name]
    require(len(matches)==1)
    clip=matches[0]
    require(clip.get('bytes')==len(b) and clip.get('frames')==100
            and clip.get('fps')==60 and clip.get('audioTracks')==0)
    digest=hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
    require(digest==clip.get('gitBlob'))
    offset=0
    kinds=set()
    while offset<len(b):
        require(len(b)-offset>=8)
        size,kind=struct.unpack_from('>I4s',b,offset)
        header=8
        if size==1:
            require(len(b)-offset>=16)
            size=struct.unpack_from('>Q',b,offset+8)[0]
            header=16
        elif size==0:
            size=len(b)-offset
        require(size>=header and size<=len(b)-offset)
        kinds.add(kind)
        offset+=size
    require({b'ftyp',b'moov',b'mdat'}<=kinds)

# Offline animal references are never loaded by the application or the installer.
# Only the documented media containers are accepted here. When a manifest is
# present, every binary must match its recorded size, SHA-256 and license.
OFFLINE_ANIMALS_ROOT=pathlib.PurePosixPath('references/technical-library/animals')
OFFLINE_ANIMALS_MANIFEST=OFFLINE_ANIMALS_ROOT/'manifest.json'
OFFLINE_ANIMALS_SUFFIXES=('.glb','.webm','.fbx','.blend','.7z','.zip')
OFFLINE_ANIMALS_MAGIC={
    '.webm':(b'\x1aE\xdf\xa3',),
    '.fbx':(b'Kaydara FBX ',),
    '.blend':(b'BLENDER',),
    '.7z':(b"7z\xbc\xaf'\x1c",),
    '.zip':(b'PK\x03\x04',b'PK\x05\x06'),
}
def load_offline_animal_manifest(tracked):
    if OFFLINE_ANIMALS_MANIFEST.as_posix() not in tracked:
        return None
    p=pathlib.Path(OFFLINE_ANIMALS_MANIFEST.as_posix())
    if any(part.is_symlink() for part in (p,*p.parents)) or not p.is_file():
        raise ValueError('Invalid offline animal manifest: not a regular file')
    data=json.loads(p.read_text(encoding='utf-8'))
    files=data.get('files') if isinstance(data,dict) else None
    if not isinstance(files,list):
        raise ValueError('Invalid offline animal manifest: missing file list')
    # Report all missing paths at once, including formats with matching basenames.
    listed={e['path'] for e in files if isinstance(e,dict) and isinstance(e.get('path'),str)}
    prefix=OFFLINE_ANIMALS_ROOT.as_posix()+'/'
    missing=sorted(name for name in tracked if name.startswith(prefix)
                   and name.lower().endswith(OFFLINE_ANIMALS_SUFFIXES)
                   and name[len(prefix):] not in listed)
    if missing:
        raise ValueError('Invalid offline animal references (not listed in manifest): '+', '.join(missing))
    return files
def check_offline_animal_binary(b,name,manifest):
    path=pathlib.PurePosixPath(name)
    def require(condition,detail):
        if not condition:
            raise ValueError(f'Invalid offline animal reference: {name} ({detail})')
    suffix=path.suffix.lower()
    if manifest is not None:
        relative=path.relative_to(OFFLINE_ANIMALS_ROOT).as_posix()
        matches=[entry for entry in manifest if isinstance(entry,dict) and entry.get('path')==relative]
        require(len(matches)==1,'duplicate manifest entry')
        entry=matches[0]
        require(entry.get('bytes')==len(b),'size mismatch')
        require(entry.get('sha256')==hashlib.sha256(b).hexdigest(),'SHA-256 mismatch')
        license_name=entry.get('license')
        require(isinstance(license_name,str) and bool(license_name.strip()),'missing license')
    if suffix=='.glb':
        check_motion_glb(b,name)
    else:
        require(any(b.startswith(prefix) for prefix in OFFLINE_ANIMALS_MAGIC[suffix]),'bad file signature')

parser=argparse.ArgumentParser()
parser.add_argument('--output',type=pathlib.Path,required=True)
args=parser.parse_args()
# A path in the index is not necessarily a regular file. Do not certify
# symlinks, gitlinks, unresolved merges or Windows-incompatible case aliases.
entries=subprocess.check_output(['git','ls-files','--stage','-z']).decode().split('\0')
files=[]
seen={}
for entry in filter(None,entries):
    metadata,name=entry.split('\t',1)
    mode,_,stage=metadata.split()
    if mode not in ('100644','100755') or stage!='0':
        raise ValueError(f'Unsupported tracked entry: {name} ({mode}, stage {stage})')
    path=pathlib.PurePosixPath(name)
    for component in path.parts:
        check_windows_component(component)
    for part in (path,*path.parents):
        spelling=part.as_posix()
        prior=seen.setdefault(spelling.casefold(),spelling)
        if prior!=spelling:
            raise ValueError(f'Windows path case collision: {prior} / {spelling}')
    files.append(name)
inventory=[]
tracked_files=set(files)
offline_animal_manifest=load_offline_animal_manifest(tracked_files)
for name in files:
    p=pathlib.Path(name)
    if any(part.is_symlink() for part in (p,*p.parents)) or not p.is_file():
        raise ValueError(f'Missing or non-regular working tree file: {name}')
    b=p.read_bytes()
    suffix=p.suffix.lower()
    if suffix in ('.webp','.png','.ico','.jpg','.jpeg'):
        if not b:
            raise ValueError(f'Empty image: {name}')
        expected={'.webp':'WEBP','.png':'PNG','.ico':'ICO','.jpg':'JPEG','.jpeg':'JPEG'}[suffix]
        with Image.open(BytesIO(b)) as img:
            if img.format != expected or min(img.size) < 1:
                raise ValueError(f'Image format or dimensions mismatch: {name}')
            img.verify()
        with Image.open(BytesIO(b)) as img:
            for frame in range(getattr(img, 'n_frames', 1)):
                img.seek(frame)
                img.load()
        kind='binary'
    elif suffix=='.mvpreset' and p.parent==pathlib.Path('experimental'):
        check_preset(b,p)
        kind='binary'
    elif suffix=='.glb' and name.startswith('research/animation/'):
        check_motion_glb(b,name)
        sums='research/animation/SHA256SUMS'
        relative=pathlib.PurePosixPath(name).relative_to('research/animation').as_posix()
        if sums not in tracked_files or (hashlib.sha256(b).hexdigest()+' '+relative) not in pathlib.Path(sums).read_text().splitlines():
            raise ValueError(f'Unverified study GLB: {name}')
        kind='binary'
    elif name.startswith(OFFLINE_ANIMALS_ROOT.as_posix()+'/') and suffix in OFFLINE_ANIMALS_SUFFIXES:
        check_offline_animal_binary(b,name,offline_animal_manifest)
        kind='binary'
    elif suffix=='.glb' and name.startswith('references/human-animation/'):
        check_motion_glb(b,name)
        kind='binary'
    elif suffix=='.mp4' and pathlib.PurePosixPath(name).is_relative_to(POSE2SIM_ROOT):
        check_reference_mp4(b,name,tracked_files)
        kind='binary'
    else:
        try:
            s=b.decode('utf-8')
        except UnicodeDecodeError as exc:
            raise ValueError(f'Invalid UTF-8 tracked file: {name}') from exc
        assert '\0' not in s, name
        if suffix=='.py': ast.parse(s,filename=name)
        elif suffix in ('.js','.mjs'): subprocess.run(['node','--check',name],check=True)
        elif suffix in ('.yaml','.yml'): yaml.safe_load(s)
        elif suffix=='.json': json.loads(s)
        elif suffix in ('.csproj','.manifest'): ET.fromstring(s)
        elif suffix=='.sh': subprocess.run(['bash','-n',name],check=True)
        kind='text'
    inventory.append({'path':name,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'kind':kind})
# Check the closed set of web modules referenced by static ESM imports.
# A packaged file that is not served by the loopback host is still broken.
tracked={entry['path'] for entry in inventory}
module_pattern=re.compile(r"""(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"](\./[^'"]+\.js)['"]""")
for name in sorted(tracked):
    if name.startswith('web/') and name.endswith('.js'):
        for relative in module_pattern.findall(pathlib.Path(name).read_text(encoding='utf-8')):
            target=(pathlib.PurePosixPath(name).parent/relative).as_posix()
            if target not in tracked:
                raise ValueError(f'Missing tracked web module: {name} -> {target}')
args.output.write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
print('Inventoried',len(inventory),'tracked files')
