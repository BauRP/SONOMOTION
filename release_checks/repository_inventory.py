import argparse, ast, hashlib, json, pathlib, subprocess, xml.etree.ElementTree as ET, yaml
from io import BytesIO
from PIL import Image

parser=argparse.ArgumentParser()
parser.add_argument('--output',type=pathlib.Path,required=True)
args=parser.parse_args()
files=subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
inventory=[]
for name in filter(None,files):
    p=pathlib.Path(name)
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
    else:
        s=b.decode('utf-8')
        assert '\0' not in s, name
        if suffix=='.py': ast.parse(s,filename=name)
        elif suffix in ('.js','.mjs'): subprocess.run(['node','--check',name],check=True)
        elif suffix in ('.yaml','.yml'): yaml.safe_load(s)
        elif suffix=='.json': json.loads(s)
        elif suffix in ('.csproj','.manifest'): ET.fromstring(s)
        elif suffix=='.sh': subprocess.run(['bash','-n',name],check=True)
        kind='text'
    inventory.append({'path':name,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'kind':kind})
args.output.write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
print('Inventoried',len(inventory),'tracked files')
