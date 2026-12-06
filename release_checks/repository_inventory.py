import argparse, ast, hashlib, json, pathlib, subprocess, xml.etree.ElementTree as ET, yaml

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
        assert b, name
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
