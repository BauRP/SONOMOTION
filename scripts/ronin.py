"""Offline ink traveller. The sword is grounded and the right arm follows its grip."""
import argparse
import json
from math import pi, sin, cos, sqrt
from pathlib import Path
import zipfile
import numpy as np
import wanderer as rig
from wanderer import bone, loft, band, origins, surfaces
from deejay import unit, swing
from silk import angles

INK='19181c'
CLOTH='39383e'
EDGE='777373'
BRASS='a77d45'
DROP=.855*(1-cos(.19))


def folds(color,chain,rows,count=18):
    start=len(surfaces[color][0])
    loft(color,chain,rows,count*4)
    for i,v in enumerate(surfaces[color][0][start:]):
        y,x,z,rx,rz=rows[i//(count*4)]
        f=.076*cos(i*pi/2+.52*y)
        v[0]+=f*(v[0]-x)
        v[2]+=f*(v[2]-z)


class Ronin:
    rate=2
    samples=240

    def build(self):
        rig.build()
        surfaces.clear()
        trunk=['Chest',('Spine',1.29,.1),('Pelvis',1.07,.11)]
        folds(CLOTH,trunk,[(y,0,0,r,d) for y,r,d in [
            (1.58,.082,.092),(1.53,.196,.12),(1.48,.235,.152),
            (1.39,.204,.156),(1.23,.177,.127),(1.135,.152,.112),(.951,.196,.166)]])
        band('282429','Pelvis',0,1.063,0,.194,.151,.128,40)
        for y,r,col in [(1.16,.183,INK),(1.14,.185,'524540'),(1.11,.187,INK)]:
            band(col,trunk,0,y,0,r,.148,.041,40)
        for i in range(5):
            band('282429' if i%2 else CLOTH,'Chest',0,1.515+.023*i,0,.191-.016*i,.153,.047,32)
        loft('4d4040','Head',[(1.814,0,0,.041,.08),(1.749,0,0,.102,.124),
             (1.69,0,.013,.11,.125),(1.655,0,.021,.093,.134),(1.6,0,.04,.071,.096)],32)
        band(INK,'Head',0,1.612,.027,.124,.135,.099,32)
        # Reed hat and two inset rims.
        folds('393639','Head',[(1.947,0,0,.023,.023),(1.89,0,0,.15,.15),
              (1.791,0,0,.342,.342),(1.767,0,0,.366,.366),(1.759,0,0,.31,.31)],36)
        band(INK,'Head',0,1.767,0,.374,.374,.014,80)
        band('645654','Head',0,1.802,0,.327,.327,.009,80)
        for s,p in [(-1,'R'),(1,'L')]:
            for i in range(7):
                x=s*(.084+.014*sin(i))
                loft(INK,'Head',[(1.77,x,.045-.025*i,.023,.027),
                   (1.61,x,.013-.028*i,.018,.02),(1.498+.031*cos(i),x,-.14-.021*i,.004,.004)],8)
            arm=[p+'Arm',(p+'Forearm',1.165,.057),(p+'Hand',.91,.028)]
            folds(CLOTH,arm,[(y,s*x,z,r,r*1.16) for y,x,z,r in [
                (1.567,.193,0,.027),(1.529,.201,0,.082),(1.466,.22,0,.106),
                (1.34,.236,0,.093),(1.19,.256,-.02,.088),(1.151,.26,-.019,.083),
                (1.096,.265,-.016,.091),(.99,.269,0,.067),(.939,.272,.009,.048)]],12)
            for y in [.933,.969,1.008]:
                band(INK,arm,s*.272,y,.009,.069,.081,.021,24)
            hand=p+'Hand'
            band('504543',hand,s*.273,.868,.019,.041,.059,.09)
            for j in range(5):
                for k,ratio in enumerate([.45,.32,.23]):
                    n=f'{p}Digit{j}_{k}'
                    x,y,z=origins[n]
                    h=[.077,.085,.079,.065,.068][j]*ratio
                    band('75615a',n,x,y-h/2,z,.01,.01,h+.006,8)
            leg=[p+'Thigh',(p+'Shin',.51,.071),(p+'Boot',.093,.04)]
            folds('2d2b31',leg,[(y,s*.109,z,r,r*1.25) for y,z,r in [
                (1.052,0,.122),(.851,0,.14),(.57,.019,.146),(.48,.013,.144),
                (.327,0,.13),(.294,0,.105),(.22,0,.049),(.069,0,.047)]],14)
            for y in [.155,.192,.229]:
                band(INK,leg,s*.11,y,0,.061,.068,.018)
            band(INK,p+'Boot',s*.111,.055,.055,.065,.138,.094,28)
            band('494341',p+'Boot',s*.111,.01,.055,.069,.144,.02,28)
        bone('Scabbard','Pelvis',-.254,.99,.42)
        for h,r,length,col in [(.49,.022,.98,'282229'),(.982,.068,.016,BRASS),
                               (1.113,.021,.25,INK),(.02,.024,.04,BRASS)]:
            band(col,'Scabbard',-.254,h+DROP,.42,r,r,length,20)
        for i in range(11):
            band('746050','Scabbard',-.254,1+DROP+.022*i,.42,.022,.022,.006)
        # Continuous strips with blended weights along the wind direction.
        for j in range(8):
            scarf=j>=6
            start=np.array([-.12+.048*j if not scarf else -.061,1.54 if not scarf else 1.607,-.124])
            step=np.array([0,-.112+.013*j if not scarf else .012,-.114-.012*(j%3)])
            for k in range(9):
                n=f'Fabric{j}_{k}'
                bone(n,'Chest' if not k else f'Fabric{j}_{k-1}',*(start+k*step))
            xyz,norm,joints,weights,idx=surfaces[['29272d','3a383c','474448','1b1b20'][j%4]]
            for i in range(25):
                f=i/24
                a=min(7,i//3)
                mix=i/3-a
                for edge in range(3):
                    v=start+i/3*step
                    v[0]+=f*(.11*sin(j*2.9)+.047*sin(8*f+j)+.028*(edge-1))
                    v[1]+=f*.054*sin(7*f+j)+(edge-1)*(.032 if scarf else .114)*(.84+.16*cos(19*f+j))
                    v[2]+=.08*f*f*sin(4*j+edge)
                    u=len(xyz)
                    xyz.append(v)
                    norm.append([-1,.32*(edge-1),.12])
                    joints.append([rig.bones[f'Fabric{j}_{a}'],rig.bones[f'Fabric{j}_{a+1}'],0,0])
                    weights.append([1-mix,mix,0,0])
                    if i and edge:
                        idx.extend([u-4,u-3,u,u-4,u,u-1])

    def pose(self,beat):
        t=beat*pi/8
        rot={'Spine':angles(.048+.022*sin(2*t),.045*sin(t)),
             'Chest':angles(.026*sin(2*t-.5),.084*sin(t+.38)),
             'Head':angles(.025+.069*cos(2*t),.29*sin(t+.73),.043*sin(3*t))}
        for j in range(8):
            for k in range(9):
                f=3*t-.65*k+.6*j
                rot[f'Fabric{j}_{k}']=angles(.102*sin(f)+.043*cos(2*f+j),.029*cos(f),.034*sin(f+j))
        for s,p in [(-1,'R'),(1,'L')]:
            rot[p+'Thigh']=angles(.19*s)
            rot[p+'Boot']=angles(-.19*s)
            for j in range(5):
                for k in range(3):
                    rot[f'{p}Digit{j}_{k}']=angles(.47 if j==4 else 0,0,-s*(.91 if s<0 else .43))
        rot['LArm']=angles(-.14,0,.17)
        rot['LForearm']=angles(-.73+.063*sin(2*t),0,-.26)
        rot['LHand']=angles(0,.54,0)
        # Lock grip to the grounded scabbard using a two-link arm, pole out.
        upper=rot['Spine']*rot['Chest']
        shoulder=origins['Spine']+rot['Spine'].apply(origins['Chest']-origins['Spine'])+upper.apply(origins['RArm']-origins['Chest'])
        v=origins['RForearm']-origins['RArm']
        w=origins['RHand']-origins['RForearm']
        wrist=np.array([-.257,1.123,.35])
        axis=unit(wrist-shoulder)
        d=np.linalg.norm(wrist-shoulder)
        pole=np.array([-.66,-.65,-.57])
        h=(np.dot(v,v)-np.dot(w,w)+d*d)/(2*d)
        elbow=axis*h+unit(pole-axis*np.dot(axis,pole))*sqrt(np.dot(v,v)-h*h)
        arm=swing(v,elbow)
        fore=swing(arm.apply(w),axis*d-elbow)*arm
        rot['RArm']=upper.inv()*arm
        rot['RForearm']=arm.inv()*fore
        rot['RHand']=fore.inv()*angles(-1.06,.05,0)

        return [0,.955-DROP,0],{n:r.as_quat() for n,r in rot.items()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    actor=Ronin()
    actor.build()
    model=rig.export('ronin',actor)
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/'ronin.glb').write_bytes(model)
    with zipfile.ZipFile(args.source) as src:
        m=json.loads(src.read('manifest.json'))
        assert m['id']=='55-ink-samurai'
        m['id']+='-3d'
        m['name']+=' 3D'
        m['assets'].append('ronin.glb')
        with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
            for name in src.namelist():
                if name!='manifest.json':
                    dst.writestr(name,src.read(name))
            dst.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
            dst.writestr('ronin.glb',model)
    print(len(rig.bones),'bones')
