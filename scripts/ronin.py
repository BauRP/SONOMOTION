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
        for i in range(4):
            r=.112+i*.057
            band('584b43','Head',0,1.947-r*.484,0,r,r,.004,64)
        # Chin cords, half mask and recessed eyes under the brim.
        for s,p in [(-1,'R'),(1,'L')]:
            loft('282328','Head',[(1.766,s*.156,0,.006,.006),
                 (1.644,s*.091,.074,.005,.005),(1.565,s*.038,.146,.004,.004)],8)
            band('211e21','Head',s*.044,1.702,.127,.036,.009,.009)
        loft('594842','Head',[(1.732,0,.122,.006,.007),(1.674,0,.151,.017,.024),
             (1.656,0,.148,.018,.015)],12)
        for s,p in [(-1,'R'),(1,'L')]:
            for i in range(7):
                x=s*(.084+.014*sin(i))
                key=f'{p}Strand{i}'
                bone(key,'Head',x,1.697,.045-.025*i)
                bone(key+'End',key,x,1.591,-.046-.026*i)
                loft(INK if i%3 else '2c262a',['Head',(key,1.69,.05),(key+'End',1.59,.048)],
                     [(1.77,x,.045-.025*i,.021,.026),
                      (1.65,x,.032-.026*i,.018,.02),
                      (1.588,x,-.048-.026*i,.015,.017),
                      (1.548+.021*cos(i),x,-.122-.031*i,.009,.011),
                      (1.503+.044*cos(i),x,-.21-.038*i,.001,.001)],8)
            # Follow the clavicle into a rounded shoulder cap.
            arm=[p+'Clavicle',(p+'Arm',1.506,.073),(p+'Forearm',1.165,.076),(p+'Hand',.91,.028)]
            folds(CLOTH,arm,[(y,s*x,z,r,r*1.16) for y,x,z,r in [
                (1.561,.185,0,.033),(1.547,.197,0,.066),(1.519,.209,0,.091),(1.466,.22,0,.106),
                (1.34,.236,0,.093),(1.235,.251,-.016,.09),(1.2,.256,-.02,.093),(1.17,.26,-.021,.092),(1.142,.261,-.019,.089),
                (1.096,.265,-.016,.091),(.99,.269,0,.067),(.939,.272,.009,.048)]],12)
            for y,r in [(1.301,.106),(1.275,.103),(1.047,.095),(1.03,.092)]:
                band('252328',arm,s*(.244 if y>1.2 else .267),y,-.011,r,r*1.13,.012,24)
            for y in [.933,.969,1.008]:
                band(INK,arm,s*.272,y,.009,.069,.081,.021,24)
            hand=p+'Hand'
            loft('504543',hand,[(y,s*.273,z,r,d) for y,z,r,d in [
                (.932,.009,.031,.036),(.902,.01,.034,.041),(.867,.013,.03,.053),
                (.839,.014,.024,.05),(.817,.013,.017,.04),(.81,.013,.006,.026)]])
            band('201f24',hand,s*.273,.903,.011,.039,.048,.032)
            band('705643',hand,s*.273,.89,.011,.04,.048,.006)
            for j in range(5):
                for k,ratio in enumerate([.45,.32,.23]):
                    n=f'{p}Digit{j}_{k}'
                    x,y,z=origins[n]
                    h=[.077,.085,.079,.065,.068][j]*ratio
                    r=(.0108 if j==4 else .0096)*(1-.066*k)
                    loft('806758',n,[(y+h*f,x,z,r*u,r*u) for f,u in
                         [(.1,.64),(0,1),(-.74,.91),(-.96,.86),(-1.07,.53)]],10)
            leg=[p+'Thigh',(p+'Shin',.51,.071),(p+'Boot',.093,.04)]
            folds('2d2b31',leg,[(y,s*.109,z,r,r*1.25) for y,z,r in [
                (1.052,0,.122),(.851,0,.14),(.57,.019,.146),(.48,.013,.144),
                (.327,0,.13),(.294,0,.105),(.22,0,.049),(.069,0,.047)]],14)
            for y in [.155,.192,.229]:
                band(INK,leg,s*.11,y,0,.061,.068,.018)
            loft(INK,p+'Boot',[(y,s*.111,z,r,d) for y,z,r,d in [
                (.129,.005,.049,.053),(.101,.014,.052,.064),(.077,.038,.059,.096),
                (.059,.061,.066,.128),(.041,.062,.066,.133),(.016,.055,.065,.137)]],28)
            for y,z,d in [(.085,.031,.09),(.065,.046,.117)]:
                band('433c39',p+'Boot',s*.111,y,z,.061,d,.008,24)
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
            # Vary the hem length across the width so the ends separate in wind.
            cols=11
            for i in range(41):
                for edge in range(cols):
                    across=edge/(cols-1)
                    v=2*across-1
                    fray=.064+.04*sin(j*5+edge*2.4)+.021*cos(7*edge+j)
                    f=i/40*(1-fray*(i/40)**4)
                    a=min(7,int(f*8))
                    mix=f*8-a
                    pos=start+8*f*step
                    fold=sin(8*across+5*f+j)
                    pos[0]+=f*(.11*sin(j*2.9)+.047*sin(8*f+j)+.033*v+.018*fold)
                    pos[1]+=f*.054*sin(7*f+j)+v*(.033 if scarf else .117)*(.84+.16*cos(19*f+j))
                    pos[2]+=.04*f*f*sin(4*j+v)
                    u=len(xyz)
                    xyz.append(pos)
                    norm.append(unit(np.array([-1,.48*cos(8*across+5*f+j),.18*fold])))
                    joints.append([rig.bones[f'Fabric{j}_{a}'],rig.bones[f'Fabric{j}_{a+1}'],0,0])
                    weights.append([1-mix,mix,0,0])
                    if i and edge:
                        idx.extend([u-cols-1,u-cols,u,u-cols-1,u,u-1])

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
            rot[p+'Clavicle']=angles(0,s*.028*sin(t),s*.031*sin(2*t-.28))
            for i in range(7):
                phase=3*t+i*.53+s*.56
                rot[f'{p}Strand{i}']=angles(.087*sin(phase),.042*cos(phase))
                rot[f'{p}Strand{i}End']=angles(.144*sin(phase-.69),.07*cos(phase-.49))
            rot[p+'Thigh']=angles(.19*s)
            rot[p+'Boot']=angles(-.19*s)
            for j in range(5):
                for k in range(3):
                    if s<0:
                        curl=(.61,1.18,.94)[k] if j<4 else (.63,.54,.48)[k]
                    else:
                        curl=(.31,.54,.35)[k]+.1*sin(2*t-.32*j-.16*k)
                    rot[f'{p}Digit{j}_{k}']=angles(.47 if j==4 else 0,0,-s*curl)
        rot['LArm']=angles(-.14,0,.17)
        rot['LForearm']=angles(-.73+.063*sin(2*t),0,-.26)
        rot['LHand']=angles(0,.54,0)
        # Lock grip to the grounded scabbard using a two-link arm, pole out.
        upper=rot['Spine']*rot['Chest']
        pivot=origins['RClavicle']
        shoulder=origins['Spine']+rot['Spine'].apply(origins['Chest']-origins['Spine'])
        shoulder+=upper.apply(pivot-origins['Chest']+rot['RClavicle'].apply(origins['RArm']-pivot))
        v=origins['RForearm']-origins['RArm']
        w=origins['RHand']-origins['RForearm']
        wrist=np.array([-.287,1.126,.328])
        axis=unit(wrist-shoulder)
        d=np.linalg.norm(wrist-shoulder)
        pole=np.array([-.66,-.65,-.57])
        h=(np.dot(v,v)-np.dot(w,w)+d*d)/(2*d)
        elbow=axis*h+unit(pole-axis*np.dot(axis,pole))*sqrt(np.dot(v,v)-h*h)
        arm=swing(v,elbow)
        fore=swing(arm.apply(w),axis*d-elbow)*arm
        rot['RArm']=(upper*rot['RClavicle']).inv()*arm
        rot['RForearm']=arm.inv()*fore
        rot['RHand']=fore.inv()*angles(-1.53,.025,0)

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
