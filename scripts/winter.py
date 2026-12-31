"""Rear-facing Santa bust, with articulated hat and independent coat shoulders."""
import argparse
import json
from math import sin, cos, pi
from pathlib import Path
import zipfile

import wanderer as rig
from wanderer import bone, surfaces, loft
from performers import Performer
from silk import angles


class Winter(Performer):
    samples = 240

    def __init__(self):
        super().__init__(True)
        self.rate = 2

    def surface(self, chain, rows):
        # Contours in the winter atlas. Follow both sides of each closed ring.
        key = '@christmas-art'
        start = len(surfaces[key][0])
        loft(key, chain, [((590-y)/600, (x-296)/600, z/600, r/600, d/600)
                          for y,x,z,r,d,_,_,_ in rows], 40)
        uv = self.uv.setdefault(key, [])
        for i in range(len(surfaces[key][0])-start):
            row, k = divmod(i, 40)
            v, cx, rx = rows[row][5:]
            uv.append([(585+cx+rx*cos(k*pi/20))/1280,(544+v)/1140])

    def build(self):
        bone('Pelvis',None,0,0)
        bone('Chest','Pelvis',0,.25)
        bone('Neck','Chest',0,.47)
        bone('Head','Neck',0,.58)
        bone('Cap','Head',.037,.916,.065)
        bone('Fold','Cap',.168,.829,.119)
        bone('Tassel','Fold',.234,.634,.147)
        bone('Pom','Tassel',.25,.55,.164)
        self.surface(['Chest',('Pelvis',.2,.18)],[
            (291,296,0,119,91,353,296,117),(339,296,0,192,132,365,296,184),
            (395,296,0,229,145,401,296,208),(487,296,0,218,159,475,296,207),
            (603,296,0,193,161,564,296,182),(712,296,0,187,150,574,296,168)])
        for s,p in [(-1,'R'),(1,'L')]:
            bone(p+'Shoulder','Chest',s*.302,.336)
            bone(p+'Arm',p+'Shoulder',s*.34,.255)
            self.surface([p+'Shoulder',(p+'Arm',.235,.065)],[
                (350,296+s*169,1,15,32,360,296+s*158,13),
                (370,296+s*189,1,52,75,387,296+s*187,40),
                (421,296+s*210,1,64,90,425,296+s*205,48),
                (503,296+s*223,0,67,99,503,296+s*218,49),
                (610,296+s*231,-10,66,93,570,296+s*229,52),
                (712,296+s*237,-19,61,88,576,296+s*229,49)])
        self.surface('Head',[(128,298,0,90,105,176,284,74),(187,297,0,106,115,190,283,79),
            (239,295,0,127,130,225,281,87),(287,295,0,139,126,247,282,93),
            (326,296,0,111,112,256,284,81)])
        self.surface(['Neck',('Chest',.454,.061)],[
            (260,296,0,91,107,278,296,85),(279,296,0,144,134,293,293,115),
            (316,296,0,176,159,317,295,151),(344,296,0,171,151,328,294,144)])
        self.surface('Head',[(11,302,0,18,22,23,297,16),(46,301,0,54,62,58,283,35),
            (106,299,0,94,103,97,276,52),(157,297,0,101,106,100,280,52)])
        self.surface('Head',[(95,296,0,92,107,107,276,66),(118,296,0,108,119,128,275,72),
            (159,296,0,114,121,155,277,74),(186,296,0,104,109,170,276,70)])
        self.surface(['Cap',('Fold',.836,.054),('Tassel',.68,.07)],[
            (15,310,22,16,24,25,316,14),(35,337,40,55,57,52,348,32),
            (76,364,63,62,61,88,375,38),(135,390,76,50,52,132,400,30),
            (184,417,82,35,34,167,416,21),(240,441,89,14,16,203,430,10)])
        self.surface('Pom',[(219,449,99,5,5,222,447,4),(235,449,99,35,35,238,443,23),
            (261,449,99,47,47,259,444,39),(289,449,99,34,34,285,444,26),
            (306,449,99,4,4,300,444,4)])

    def pose(self,beat):
        a=beat*pi/8
        rot={'Chest':angles(.026*sin(2*a),.046*sin(a),.028*cos(a)),
             'Neck':angles(.017*cos(2*a),.064*sin(a-.26),.021*sin(2*a)),
             'Head':angles(.093*sin(2*a-.32),.214*sin(a-.59),.052*cos(2*a+.28)),
             'Cap':angles(.01*sin(2*a),0,.032*sin(3*a-.5)),
             'Fold':angles(.053*cos(3*a),0,.112*sin(3*a-1.02)),
             'Tassel':angles(.081*cos(3*a-.61),0,.165*sin(3*a-1.54)),
             'Pom':angles(0,.17*sin(3*a),.21*sin(3*a-2.14))}
        for s,p in [(-1,'R'),(1,'L')]:
            rot[p+'Shoulder']=angles(.042*sin(2*a+s*.33),0,s*.022*sin(2*a))
            rot[p+'Arm']=angles(.04*cos(2*a+s*.23),0,-s*.014*sin(2*a))
        return [0,0,0],{k:v.as_quat() for k,v in rot.items()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('preset',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    actor=Winter()
    actor.build()
    glb=rig.export('winter',actor)
    args.output.mkdir(exist_ok=True,parents=True)
    (args.output/'winter.glb').write_bytes(glb)
    with zipfile.ZipFile(args.preset) as src:
        m=json.loads(src.read('manifest.json'))
        assert m['id']=='15-christmas'
        m['id']+='-3d'
        m['name']+=' 3D'
        m['assets'].append('winter.glb')
        with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
            for n in src.namelist():
                if n!='manifest.json':
                    dst.writestr(n,src.read(n))
            dst.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
            dst.writestr('winter.glb',glb)
    print(len(rig.bones),len(glb))
