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


def sweep(color, path, sides=16):
    """A continuous bend with a transported cross-section and blended joints."""
    xyz,norm,joints,weights,idx=surfaces[color]
    points=[np.asarray(row[0]) for row in path]
    x=np.array([1.,0.,0.])
    for i,(_,radius,parent,child,f) in enumerate(path):
        axis=unit(points[min(i+1,len(path)-1)]-points[max(0,i-1)])
        x=unit(x-axis*(axis@x))
        y=np.cross(axis,x)
        base=len(xyz)
        for j in range(sides):
            theta=j*2*pi/sides
            n=x*cos(theta)+y*sin(theta)
            xyz.append(points[i]+radius*n)
            norm.append(n)
            joints.append([rig.bones[parent],rig.bones[child],0,0])
            weights.append([1-f,f,0,0])
            if i:
                u,v=base+j,base+(j+1)%sides
                idx.extend([u-sides,v-sides,u,v-sides,v,u])


def sleeve(p):
    collar,arm,elbow,wrist=[p+k for k in ('Collar','Arm','Elbow','Wrist')]
    a,b,c=[origins[k] for k in (arm,elbow,wrist)]
    upper,lower=b-a,c-b
    path=[(a+upper*t,r,collar,arm,f) for t,r,f in
          [(-.28,.002,.22),(-.24,.047,.35),(-.15,.074,.58),(0,.088,.83),
           (.16,.086,.98),(.38,.078,1),(.55,.071,1),(.62,.075,1)]]
    # Round the elbow with a quadratic arc and distribute flexion across it.
    for i in range(9):
        t=i/8
        path.append((b-upper*.31*(1-t)**2+lower*.35*t*t,
                     .068+.003*cos(t*4*pi),arm,elbow,t*t*(3-2*t)))
    path.extend((b+lower*t,r,elbow,wrist,0) for t,r in
                [(.46,.066),(.59,.06),(.68,.063),(.74,.056),(.8,.059),(.91,.047)])
    sweep(RED,path,20)
    sweep(CUFF,[(b+lower*t,r,elbow,wrist,f) for t,r,f in
                [(.864,.045,0),(.88,.052,0),(.986,.046,.13),(1.014,.04,.25)]])
    for t in (.9,.956):
        sweep('692134',[(b+lower*u,.052-(u-.9)*.049,elbow,wrist,.05)
                        for u in (t,t+.012)])


def hand(p,s):
    wrist=p+'Wrist'
    loft('a96c50',wrist,[(y,s*.105,z,r,d) for y,z,r,d in [
        (.236,.351,.016,.018),(.226,.356,.037,.044),(.208,.359,.044,.052),
        (.186,.363,.039,.05),(.18,.371,.02,.031)]])
    for j in range(5):
        name=p+'Finger'+str(j)
        joint=name+'Mid'
        # Thumb branches medially. Longer fingers curl over the knee.
        x=.079+.017*j if j<4 else .072
        start=np.array([s*x,.202,.395-.004*abs(j-1)]) if j<4 else np.array([s*x,.204,.352])
        direction=unit(np.array([s*(j-1.5)*.054,-.24,1]) if j<4 else np.array([-s*.65,-.22,1]))
        length=[.069,.077,.071,.056,.052][j]
        middle=start+direction*length*.51
        bone(name,wrist,*start)
        bone(joint,name,*middle)
        r=.0084 if j<4 else .011
        sweep('aa7154',[(start+direction*length*t,r*width,name,joint,f)
                         for t,width,f in [(-.18,1.1,0),(.29,1,0),(.5,1.04,.5),
                         (.68,.91,1),(.91,.85,1),(.98,.64,1),(1.02,.05,1)]],10)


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
        loft('321b20','Head',[(.778,0,.245,.072,.079),(.70,0,.245,.092,.085),
             (.65,0,.244,.085,.073),(.59,0,.231,.046,.056)],24)
        loft('a96c50','Head',[(.79,0,.257,.033,.054),(.75,0,.268,.073,.081),
             (.703,0,.267,.077,.079),(.676,0,.267,.073,.075),(.635,0,.274,.058,.062),
             (.61,0,.29,.041,.039),(.602,0,.30,.022,.021)],24)
        loft('b67456','Head',[(.718,0,.339,.005,.004),(.682,0,.346,.011,.014),
             (.668,0,.345,.016,.016),(.662,0,.342,.009,.009)])
        band('693433','Head',0,.644,.337,.022,.004,.005)
        band('945546','Head',0,.638,.336,.017,.004,.005)
        for side in (-1,1):
            band('46292a','Head',side*.032,.725,.34,.022,.005,.007)
            band('38232a','Head',side*.031,.705,.34,.017,.005,.004)
            band('291b20','Head',side*.062,.724,.311,.012,.014,.061)
        # Jacket closure follows the soft spine weights, including the waist folds.
        loft('492332',trunk,[(y,0,z,.006,.005) for y,z in [
            (.597,.246),(.546,.242),(.456,.227),(.336,.187),(.296,.174),
            (.271,.164),(.232,.164),(.174,.144),(.144,.137)]],8)
        band('ad8470',trunk,0,.518,.241,.006,.006,.032,10)
        for side in (-1,1):
            loft('c49b84',trunk,[(y,side*x,z,.003,.003) for y,x,z in [
                (.586,.045,.238),(.543,.048,.24),(.498,.052,.236),
                (.447,.047,.226),(.42,.052,.216)]],8)
            band('47323a',trunk,side*.052,.422,.216,.005,.005,.019,8)
        loft('89273a','Head',[(y,0,z,r,d) for y,z,r,d in [
            (.884,.167,.026,.034),(.858,.185,.093,.099),(.804,.18,.135,.159),
            (.757,.188,.144,.19),(.723,.145,.143,.17),(.665,.119,.136,.144),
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
            bone(p+'Collar','Chest',s*.052,.514,.091)
            bone(p+'Arm',p+'Collar',s*.174,.529,.094)
            bone(p+'Elbow',p+'Arm',s*.203,.25,.092)
            bone(p+'Wrist',p+'Elbow',s*.109,.214,.322)
            sleeve(p)
            hand(p,s)
            band('60484a',p+'Ankle',x,-.402,.484,.069,.136,.008,24)
            for k in range(4):
                band('856b60',p+'Ankle',x,-.324-.009*k,.502+.017*k,.038,.006,.006,10)
            band('1b2537',p+'Knee',x,-.288,.435,.056,.056,.038,20)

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
            collar=angles(0,.035*sin(2*a+s),s*.052*sin(2*a+.6*s))
            rot[p+'Collar']=collar
            pivot=origins[p+'Collar']
            shoulder=base+upper.apply(pivot-origins['Chest']+collar.apply(origins[p+'Arm']-pivot))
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
            rot[p+'Arm']=(upper*collar).inv()*arm
            rot[p+'Elbow']=arm.inv()*fore
            rot[p+'Wrist']=fore.inv()
            for j in range(5):
                name=p+'Finger'+str(j)
                curl=(.5+.5*sin(4*a+j*.39+s))**3
                rot[name]=angles(.08+.12*curl)
                rot[name+'Mid']=angles(.22+.31*curl)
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
