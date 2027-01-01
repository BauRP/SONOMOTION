"""Exercise the real inventory command against isolated Git indexes."""
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile

SCRIPT=Path(__file__).with_name('repository_inventory.py').resolve()


class InventoryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)/'checkout'
        self.root.mkdir()
        self.output=Path(self.tmp.name)/'inventory.json'
        self.git('init','-q')
        self.git('config','core.ignorecase','false')

    def git(self,*args,input=None):
        return subprocess.run(['git',*args],cwd=self.root,input=input,
                              capture_output=True,text=True,check=True).stdout.strip()

    def track(self,name,content='valid text\n'):
        p=self.root/name
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(content,encoding='utf-8')
        self.git('add','--',name)
        return p

    def inventory(self):
        return subprocess.run([sys.executable,str(SCRIPT),'--output',str(self.output)],
                              cwd=self.root,capture_output=True,text=True,timeout=20)

    def rejected(self,message):
        result=self.inventory()
        self.assertNotEqual(result.returncode,0,result.stdout)
        self.assertIn(message,result.stderr)
        self.assertFalse(self.output.exists())

    def test_regular_files_and_module(self):
        p=self.track('plain.txt')
        self.track('web/module.js','export const value=1;\n')
        self.track('web/main.js',"import {value} from './module.js';\n")
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)
        entries={x['path']:x for x in json.loads(self.output.read_text())}
        self.assertEqual(set(entries),{'plain.txt','web/module.js','web/main.js'})
        self.assertEqual(entries['plain.txt']['sha256'],hashlib.sha256(p.read_bytes()).hexdigest())

    def motion_glb(self,valid=True):
        model={'asset':{'version':'2.0'},'animations':[{'channels':[],'samplers':[]}],
               'buffers':[{'byteLength':4}]}
        payload=json.dumps(model).encode()
        payload+=b' '*(-len(payload)%4)
        body=struct.pack('<I4s',len(payload),b'JSON')+payload+struct.pack('<I4s',4,b'BIN\x00')+b'\x84\x00\x01\x02'
        return struct.pack('<4sII',b'glTF',2,12+len(body)+(0 if valid else 1))+body

    def test_experimental_preset(self):
        p=self.track('experimental/pilot.mvpreset')
        def pack(data):
            with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z:
                z.writestr('manifest.json',json.dumps(dict(id='pilot',assets=['actor.glb'])))
                z.writestr('actor.glb',data)
        pack(self.motion_glb(False))
        self.rejected('Invalid motion GLB:')
        pack(self.motion_glb())
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)
        self.assertEqual(json.loads(self.output.read_text())[0]['kind'],'binary')

    def test_offline_animal_manifest_checks_both_models(self):
        root='references/technical-library/animals/'
        data=self.motion_glb()
        names=['quaternius/Sheep.glb','quaternius/Stag.glb']
        for name in names:
            p=self.track(root+name)
            p.write_bytes(data)
            self.git('add','--',root+name)
        def entry(name):
            return dict(path=name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),license='CC0-1.0')
        def register(*rows):
            self.track(root+'manifest.json',json.dumps(dict(files=list(rows))))
        # Same filenames elsewhere in the collection do not cover these two files.
        register(entry('archive/Stag.glb'),entry('archive/Sheep.glb'))
        self.rejected(', '.join(root+n for n in names))
        sheep,stag=map(entry,names)
        register(sheep,stag,stag)
        self.rejected('duplicate manifest entry')
        for field,value,error in [('bytes',0,'size mismatch'),('sha256','0'*64,'SHA-256 mismatch'),
                                  ('license','  ','missing license')]:
            register(sheep,{**stag,field:value})
            self.rejected(error)
        register(sheep,stag)
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)
        self.assertEqual(sorted(e['path'] for e in json.loads(self.output.read_text())
                                if e['kind']=='binary'),[root+n for n in names])

    def test_motion_glb_binary(self):
        p=self.track('references/human-animation/walk.glb')
        p.write_bytes(self.motion_glb())
        self.git('add','--',p.relative_to(self.root).as_posix())
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)
        entry=json.loads(self.output.read_text())[0]
        self.assertEqual(entry['kind'],'binary')
        self.assertEqual(entry['sha256'],hashlib.sha256(p.read_bytes()).hexdigest())

    def test_invalid_motion_glb(self):
        p=self.track('references/human-animation/walk.glb')
        p.write_bytes(self.motion_glb(False))
        self.git('add','--',p.relative_to(self.root).as_posix())
        self.rejected('Invalid motion GLB:')

    def test_non_motion_binary_not_accepted_as_text(self):
        p=self.track('other.glb')
        p.write_bytes(self.motion_glb())
        self.git('add','--','other.glb')
        self.rejected('Invalid UTF-8 tracked file: other.glb')

    def reference_mp4(self,folder='references/human-animation/pose2sim',valid=True):
        name=folder+'/cam01.mp4'
        def box(kind,payload):
            return struct.pack('>I4s',8+len(payload),kind)+payload
        data=box(b'ftyp',b'isom\x00\x00\x00\x00')+box(b'moov',b'')+box(b'mdat',b'\xe2\x00')
        if not valid:
            data=data[:-1]
        p=self.track(name)
        p.write_bytes(data)
        self.git('add','--',name)
        clip={'path':'cam01.mp4','bytes':len(data),'frames':100,'fps':60,'audioTracks':0,
              'gitBlob':hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()}
        self.track(folder+'/manifest.json',json.dumps({'clips':[clip]}))
        return p

    def test_reference_mp4_binary(self):
        p=self.reference_mp4()
        self.reference_mp4('references/human-animation/pose2sim/multi-person')
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)
        entries={x['path']:x for x in json.loads(self.output.read_text())}
        entry=entries[p.relative_to(self.root).as_posix()]
        self.assertEqual(entry['kind'],'binary')
        self.assertEqual(entry['sha256'],hashlib.sha256(p.read_bytes()).hexdigest())

    def test_reference_mp4_corrupt_container(self):
        self.reference_mp4(valid=False)
        self.rejected('Invalid reference MP4:')

    def test_reference_mp4_hash_mismatch(self):
        p=self.reference_mp4()
        data=p.read_bytes()
        p.write_bytes(data[:-1]+b'\x01')
        self.rejected('Invalid reference MP4:')

    def test_reference_mp4_untracked_manifest(self):
        self.reference_mp4()
        self.git('rm','--cached','--','references/human-animation/pose2sim/manifest.json')
        self.rejected('Invalid reference MP4:')

    def test_other_mp4_not_accepted(self):
        self.reference_mp4('other')
        self.rejected('Invalid UTF-8 tracked file: other/cam01.mp4')

    def test_tracked_symlink(self):
        self.track('target.txt')
        (self.root/'link.txt').symlink_to('target.txt')
        self.git('add','link.txt')
        self.rejected('Unsupported tracked entry: link.txt')

    def test_replaced_working_file(self):
        self.track('target.txt')
        p=self.track('regular.txt')
        p.unlink()
        p.symlink_to('target.txt')
        self.rejected('Missing or non-regular working tree file: regular.txt')

    def test_replaced_parent_directory(self):
        self.track('web/module.js','export const value=1;\n')
        (self.root/'web').rename(self.root/'outside')
        (self.root/'web').symlink_to('outside',target_is_directory=True)
        self.rejected('Missing or non-regular working tree file: web/module.js')

    def test_windows_case_collisions(self):
        self.track('Folder/one.txt')
        self.track('folder/two.txt')
        self.rejected('Windows path case collision: Folder / folder')

    def test_windows_incompatible_components(self):
        for name in ('CON.txt', 'folder/AUX.txt', 'COM¹.txt', 'LPT9', 'file.',
                     'file ', 'a:b', 'a?b', 'a*b', 'a|b', 'a<b', 'a>b',
                     'a"b', 'a\\b', 'a\x01b'):
            with self.subTest(name=name):
                p=self.track(name)
                self.rejected('Windows-incompatible path component:')
                self.git('rm','--cached','--',name)
                p.unlink()

    def test_windows_valid_components(self):
        for name in ('COM0.txt','COM10.txt','AUXiliary','Фиолетовое дерево.webp.txt','folder/a b.txt'):
            self.track(name)
        result=self.inventory()
        self.assertEqual(result.returncode,0,result.stderr)

    def test_unmerged_index(self):
        self.track('conflict.txt')
        sha=self.git('rev-parse',':conflict.txt')
        self.git('update-index','--force-remove','conflict.txt')
        self.git('update-index','--index-info',input=f'100644 {sha} 1\tconflict.txt\n100644 {sha} 2\tconflict.txt\n')
        self.rejected('Unsupported tracked entry: conflict.txt')

    def test_missing_module_still_rejected(self):
        self.track('web/main.js',"import './missing.js';\n")
        self.rejected('Missing tracked web module:')


if __name__=='__main__':
    unittest.main()
