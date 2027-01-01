"""Make the three independently posed figurines for filmDolls."""
import argparse
import json
from math import sin, cos, pi, atan2
from pathlib import Path
import subprocess
import sys
import zipfile

import numpy as np
import wanderer as rig
from ensemble import oval
from silk import Silk, angles
from performers import Performer

KEYS=('mid','bass','high')


class Figurine(Silk):
    def __init__(self,key):
        Performer.__init__(self,False)
        self.pod=False
        self.key=key
        self.samples=48
        self.rate=4
        self.skin=self.glove={'mid':'cfcac9','bass':'c68949','high':'e8e1da'}[key]

    def build(self):
        super().build()
        palette={
            'mid': ['343342','747586','dedada','a3a0ab','b8b4b8'],
            'bass':['794827','c88e42','f6d492','c18444','dda963'],
            'high':['635f68','ada9b7','fffbfb','cbc2c7','e0dae3']
        }[self.key]
        # Different hem lengths and scallop counts for the three costumes.
        order=KEYS.index(self.key)
        for layer,color in enumerate(['d1b599','f6e3c6']):
            for pt in rig.surfaces[color][0]:
                a=atan2(pt[2],pt[0])
                w=max(0,min(1,(1.05-pt[1])/.25))
                pt[1]-=w*(.096+.026*order+.014*cos((8+order*2)*a))
                pt[::2]*=1+w*(.08+.035*order)
            # Recompute normals after changing the hem and scallops. The
            # untouched loft normals would shade every fold like a cone.
            vertices,normals,_,_,_=rig.surfaces[color]
            grid=np.asarray(vertices).reshape(-1,112,3)
            around=np.roll(grid,-1,axis=1)-np.roll(grid,1,axis=1)
            vectors=np.cross(around,np.gradient(grid,axis=0))
            vectors/=np.maximum(np.linalg.norm(vectors,axis=2,keepdims=True),1e-9)
            normals[:]=list(vectors.reshape(-1,3))
        for old,new in zip(['d1b599','f6e3c6','fff0ce','e9c59e','f4dfc6'],palette):
            rig.surfaces[new]=rig.surfaces.pop(old)

        # A different comb silhouette, gems and neckline for each panel.
        for i in range(-3-order,4+order):
            a=i*.19
            height=(.013+.009*order)*(.65+.35*cos(i*pi))+.022*cos(a)
            oval(palette[2],'Head',.091*sin(a),1.797+.037*cos(a),.02+.072*cos(a),
                 .009,height,.007,8)
            oval(palette[0],'Head',.091*sin(a),1.797+.037*cos(a)+height,.02+.072*cos(a),
                 .007,.009,.007,8)
        for i in range(-6,7):
            a=i*.19
            oval(palette[2],'Chest',.101*sin(a),1.485+.054*(1-cos(a)),.121*cos(a),
                 .009,.009,.009,8)
        for s,p in [(-1,'R'),(1,'L')]:
            rig.band(palette[2],p+'Hand',s*.273,.909,.01,.029,.031,.014,20)

    def wrap(self,image,chain,rows,back,n=32):
        if chain=='Head':
            return super().wrap(image,chain,rows,back,n)
        # Use the costume from the original panel, retaining the folded waist.
        image='film-doll-'+self.key
        center=[132,110,118][KEYS.index(self.key)]
        mapped=[(*r[:5],min(87,max(9,9+(1.54-r[0])*165)),center,r[3]*161) for r in rows]
        super().wrap(image,chain,mapped,'49311b' if self.key=='bass' else '312e37',n)

    def anchors(self,poses):
        return {'filmFigurine':self.key}

    def pose(self,beat):
        # Independent idle clip for standalone GLB viewers. In SonoMotion the
        # same joints are driven by the audio history at the requested time.
        f=sin(beat*pi/8)
        q={'Chest':angles(z=.06*f),'Head':angles(y=.23*f),'Silk':angles(z=-.08*f)}
        for s,p in [(-1,'R'),(1,'L')]:
            q[p+'Arm']=angles(z=s*1.24+.33*f)
            q[p+'Forearm']=angles(-.2,0,s*.31)
        self.correctives(q)
        return [0,1.032,0],{n:r.as_quat() for n,r in q.items()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--part',choices=KEYS)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    if args.part:
        actor=Figurine(args.part)
        actor.build()
        (args.output/('doll-'+args.part+'.glb')).write_bytes(rig.export('doll',actor))
    else:
        with zipfile.ZipFile(args.source) as src:
            m=json.loads(src.read('manifest.json'))
            assert m['id']=='42-film-dolls'
            m['name']+=' 3D'
            m['id']+='-3d'
            with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
                for name in src.namelist():
                    if name!='manifest.json':
                        dst.writestr(name,src.read(name))
                for key in KEYS:
                    subprocess.run([sys.executable,__file__,args.source,args.output,'--part',key],check=True)
                    asset='doll-'+key+'.glb'
                    dst.write(args.output/asset,asset)
                    m['assets'].append(asset)
                dst.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
