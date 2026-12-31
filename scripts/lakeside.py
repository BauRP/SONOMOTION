"""Seated figure for the rain scene. Seat plane y=0, forward axis +Z."""
import argparse
import json
from math import sin, cos, pi, sqrt
from pathlib import Path
import zipfile
import numpy as np
import wanderer as rig
from wanderer import bone, origins, surfaces, loft, band
from silk import angles
from deejay import unit, swing

RED='792334'
CUFF='471426'
DENIM='263143'
SHOE='282128'


def limb(color,parent,tip,rows):
    """Cross sections perpendicular to the bone, in the seated bind pose."""
    a,b=origins[parent],origins[tip]
    axis=unit(b-a)
    x=unit(np.cross(axis,[1,0,0]))
    y=np.cross(axis,x)
    xyz,norm,joints,weights,idx=surfaces[color]
    for i,(fraction,r) in enumerate(rows):
        base=len(xyz)
        for j in range(16):
            n=x*cos(j*pi/8)+y*sin(j*pi/8)
            xyz.append(a+(b-a)*fraction+r*n)
            norm.append(n)
            joints.append([rig.bones[parent],0,0,0])
            weights.append([1,0,0,0])
            if i:
                u=base+j
                v=base+(j+1)%16
                idx.extend([u-16,v-16,u,v-16,v,u])


class Lakeside:
    samples=240
    rate=2

    def build(self):
        bone('Pelvis',None,0,.09)
        bone('Spine','Pelvis',0,.188)
        bone('Chest','Spine',0,.393,.059)
        bone('Neck','Chest',0,.57,.134)
        bone('Head','Neck',0,.636,.159)
        band(DENIM,'Pelvis',0,.089,.009,.165,.134,.178,28)
        trunk=['Chest',('Spine',.38,.075),('Pelvis',.18,.069)]
        loft(RED,trunk,[(y,0,z,r,d) for y,z,r,d in [
           (.64,.122,.072,.105),(.593,.102,.142,.144),(.546,.069,.204,.173),
           (.456,.044,.221,.183),(.336,.023,.191,.164),(.296,.015,.198,.159),
           (.271,.012,.182,.152),(.232,.01,.192,.154),(.174,0,.179,.144),(.107,0,.166,.134)]],32)
        band(CUFF,trunk,0,.132,0,.182,.153,.063,28)
        # Face sits inside the deep rim of the hood.
        loft('925c45','Head',[(.798,0,.235,.035,.037),(.749,0,.235,.084,.106),
             (.671,0,.236,.089,.086),(.603,0,.236,.048,.055)],24)
        loft('321b20','Head',[(.703,0,.252,.094,.076),(.65,0,.244,.085,.061),
             (.591,0,.222,.046,.046)],24)
        loft('89273a','Head',[(y,0,z,r,d) for y,z,r,d in [
            (.884,.167,.026,.034),(.858,.185,.093,.099),(.804,.18,.135,.159),
            (.757,.188,.144,.19),(.723,.163,.143,.185),(.665,.119,.136,.144),
            (.596,.081,.117,.119),(.539,.08,.126,.116)]],32)
        for s,p in [(-1,'R'),(1,'L')]:
            x=s*.093
            bone(p+'Thigh','Pelvis',x,.09,0)
            bone(p+'Knee',p+'Thigh',x,.079,.424)
            bone(p+'Ankle',p+'Knee',x,-.322,.425)
            limb(DENIM,p+'Thigh',p+'Knee',[(-.1,.05),(0,.086),(.3,.089),(.77,.08),(.97,.078),(1.12,.052),(1.17,.001)])
            loft(DENIM,p+'Knee',[(y,x,z,r,r) for y,z,r in [
                (.155,.425,.018),(.116,.423,.065),(.072,.43,.076),(-.033,.43,.066),
                (-.214,.431,.049),(-.261,.433,.059),(-.308,.435,.053)]],20)
            loft(SHOE,p+'Ankle',[(y,x,z,r,d) for y,z,r,d in [
                (-.277,.429,.051,.054),(-.33,.439,.061,.079),(-.36,.478,.066,.126),
                (-.397,.484,.068,.135),(-.416,.482,.065,.133)]],24)
            band('181621',p+'Ankle',x,-.414,.483,.067,.137,.022,24)
            bone(p+'Arm','Chest',s*.174,.529,.094)
            bone(p+'Elbow',p+'Arm',s*.203,.25,.092)
            bone(p+'Wrist',p+'Elbow',s*.109,.214,.322)
            limb(RED,p+'Arm',p+'Elbow',[(-.24,.005),(-.15,.067),(0,.087),(.24,.082),(.78,.067),(1,.068),(1.2,.021)])
            limb(RED,p+'Elbow',p+'Wrist',[(-.22,.023),(-.09,.064),(.18,.072),(.48,.068),(.63,.057),(.76,.059),(.95,.046)])
            limb(CUFF,p+'Elbow',p+'Wrist',[(.87,.049),(1.01,.046)])
            band('a96c50',p+'Wrist',s*.105,.207,.356,.041,.061,.059)
            for j in range(5):
                n=p+'Finger'+str(j)
                bone(n,p+'Wrist',s*(.073+.015*j),.202,.39)
                band('aa7154',n,s*(.073+.015*j),.192,.414,.009,.037-.004*abs(j-2),.021,10)

    def pose(self,beat):
        a=beat*pi/8
        spine=angles(.047*sin(2*a),.061*sin(a),.018*cos(2*a))
        chest=angles(.022*sin(2*a-.4),.036*sin(a-.3))
        rot={'Spine':spine,'Chest':chest,'Neck':angles(.033*cos(2*a)),
             'Head':angles(.12*sin(2*a-.6),.19*sin(a-.72),.035*cos(3*a))}
        upper=spine*chest
        base=origins['Spine']+spine.apply(origins['Chest']-origins['Spine'])
        for s,p in [(-1,'R'),(1,'L')]:
            step=.16+.23*sin(3*a+s*1.15)+.033*sin(6*a+s)
            rot[p+'Knee']=angles(step)
            rot[p+'Ankle']=angles(-.46*step+.084*cos(3*a+s*1.15),s*.096)
            # Two fixed wrist targets on the thighs. Keep elbows outside the coat.
            shoulder=base+upper.apply(origins[p+'Arm']-origins['Chest'])
            v=origins[p+'Elbow']-origins[p+'Arm']
            w=origins[p+'Wrist']-origins[p+'Elbow']
            target=origins[p+'Wrist']-shoulder
            axis=unit(target)
            pole=np.array([s*.61,-.75,-.87])
            d=np.linalg.norm(target)
            h=(v@v-w@w+d*d)/(2*d)
            e=axis*h+unit(pole-axis*(pole@axis))*sqrt(v@v-h*h)
            arm=swing(v,e)
            fore=swing(arm.apply(w),target-e)*arm
            rot[p+'Arm']=upper.inv()*arm
            rot[p+'Elbow']=arm.inv()*fore
            rot[p+'Wrist']=fore.inv()
            for j in range(5):
                rot[p+'Finger'+str(j)]=angles(.09+.064*sin(4*a+j*.34+s))
        return [0,.09,0],{k:v.as_quat() for k,v in rot.items()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('preset',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    actor=Lakeside()
    actor.build()
    glb=rig.export('lakeside',actor)
    args.output.mkdir(exist_ok=True,parents=True)
    (args.output/'lakeside.glb').write_bytes(glb)
    with zipfile.ZipFile(args.preset) as src:
        m=json.loads(src.read('manifest.json'))
        assert m['id']=='14-lake'
        m['id']+='-3d'
        m['name']+=' 3D'
        m['assets'].append('lakeside.glb')
        with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
            for n in src.namelist():
                if n!='manifest.json':
                    dst.writestr(n,src.read(n))
            dst.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
            dst.writestr('lakeside.glb',glb)
    print(len(rig.bones),len(glb))
