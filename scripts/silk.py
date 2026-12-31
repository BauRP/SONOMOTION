"""Offline generation of the ballet and submerged figures for SonoMotion."""
import argparse
import json
from math import sin, cos, pi
from pathlib import Path
import subprocess
import zipfile

import numpy as np
from scipy.spatial.transform import Rotation as R

import wanderer as rig
from wanderer import ROOT, band, loft, bone, origins, nodes, surfaces
from performers import Performer


def angles(x=0,y=0,z=0):
    return R.from_euler('xyz',[x,y,z])


def points(root, rotations):
    result={}
    def visit(i,base,frame):
        n=nodes[i]
        name=n['name']
        pos=base+frame.apply(n['translation']) if i else np.array(root)
        result[name]=pos
        if name in rotations:
            frame=frame*R.from_quat(rotations[name])
        for child in n.get('children',[]):
            visit(child,pos,frame)
    visit(0,None,R.identity())
    return result


class Silk(Performer):
    def __init__(self,pod):
        super().__init__(False)
        self.pod=pod
        self.skin='357b7c' if pod else 'e7b994'
        self.glove=self.skin
        self.samples=240 if pod else 576
        if pod:
            self.rate=2
        else:
            # Sample the same port de bras and CMU cues as the stock preset.
            code="""import {balletPose,balletSequence} from './web/expansion_scenes.js';
            const duration=balletSequence.reduce((n,r)=>n+r[10],0)/1.24;
            console.log(JSON.stringify([duration,Array.from({length:577},(_,i)=>balletPose(i*duration/576))]));"""
            duration,self.sequence=json.loads(subprocess.check_output(
                ['node','--input-type=module','-e',code],cwd=ROOT))
            self.rate=16/duration
            # Bring the non-periodic head and wrist accents back into phase.
            for i in range(529,577):
                f=(i-528)/48
                for key in self.sequence[0]:
                    self.sequence[i][key]+=f*f*(3-2*f)*(self.sequence[0][key]-self.sequence[-1][key])

    def build(self):
        rig.build()
        surfaces.clear()
        trunk=['Chest',('Spine',1.29,.11),('Pelvis',1.07,.09)]
        fabric='226165' if self.pod else 'ebd6ba'
        band('bb906c' if self.pod else self.skin,'Neck',0,1.561,.009,.049,.059,.168)
        body=[(1.54,.086,.071,15,28),(1.505,.162,.087,34,65),
              (1.468,.184,.098,54,75),(1.394,.157,.122,89,62),
              (1.329,.153,.114,116,60),(1.24,.118,.087,159,46),
              (1.174,.119,.094,184,43),(1.086,.147,.107,209,61),
              (.997,.163,.12,233,72),(.924,.153,.118,250,50),(.87,.109,.092,273,26)]
        if self.pod:
            loft(fabric,'Pelvis',[(1.018,0,0,.153,.113),(.94,0,0,.171,.131),
                 (.884,0,0,.166,.125),(.851,0,0,.14,.103),(.833,0,0,.087,.067)],28)
            loft(fabric,trunk,[(y,0,0,x,d) for y,x,d,*_ in body],32)
            for y,x,d in [(1.515,.14,.082),(1.209,.122,.096),(1.18,.124,.098)]:
                band('c8a15c',trunk,0,y,0,x,d,.015,32)
            self.wrap('pod-face','Head',[(y,0,.028,x,d,v,c,r) for y,x,d,v,c,r in [
                (1.828,.048,.069,83,184,61),(1.796,.095,.103,143,173,89),
                (1.733,.104,.116,217,167,103),(1.683,.094,.119,288,162,90),
                (1.64,.082,.106,342,151,86),(1.603,.047,.075,393,161,49)]],'b1aca0')
            self.hair()
            for side in [-1,1]:
                for zsign in [-1,1]:
                    loft('8ac4b2',trunk,[(y,side*x,zsign*z,.006,.006) for y,x,z in [
                        (1.515,.09,.07),(1.46,.112,.081),(1.39,.095,.101),
                        (1.329,.069,.105),(1.24,.046,.083),(1.176,.063,.083),
                        (1.086,.082,.091)]],9)
        else:
            self.wrap('77-ballet-light-rig',trunk,[(y,0,0,x,d,v,450,r) for y,x,d,v,r in body],fabric,40)
            self.wrap('77-ballet-light-rig','Head',[(y,0,.027,x,d,v,c,r) for y,x,d,v,c,r in [
                (1.831,.031,.056,18,140,41),(1.802,.089,.1,38,137,54),
                (1.754,.105,.124,66,138,62),(1.702,.098,.121,97,131,73),
                (1.65,.079,.105,132,116,64),(1.61,.041,.073,154,111,59)]],'61402a')
            loft('57331e','Head',[(1.803,0,-.107,.016,.016),(1.787,0,-.11,.046,.047),
                (1.75,0,-.111,.067,.067),(1.71,0,-.115,.067,.064),
                (1.675,0,-.115,.046,.044),(1.662,0,-.114,.014,.014)],24)
            band('edd29a','Head',0,1.729,-.101,.08,.08,.018,24)
            for i in range(14):
                a=i*pi/7
                band('ffedc4','Head',.08*cos(a),1.73+.067*sin(a),-.115,.011,.012,.021,8)
            # Pearls and tucked hair around the bun, visible in profile.
            from ensemble import oval
            for i in range(17):
                a=i*2*pi/17
                oval(['774a31','532f20','603d2b'][i%3],'Head',.075*cos(a),
                     1.741+.07*sin(a),-.069,.027,.028,.029,9)
            for side in [-1,1]:
                oval(self.skin,'Head',.092*side,1.69,.034,.014,.025,.014)
                oval('fff1ca','Head',.101*side,1.666,.036,.009,.011,.009)
                loft('ca985e',trunk,[(y,side*x,z,.003,.004) for y,x,z in [
                    (1.5,.108,-.066),(1.41,.094,-.1),(1.33,.075,-.102),
                    (1.24,.06,-.079),(1.174,.066,-.081),(1.109,.081,-.084)]],9)
            self.skirt()
        for s,p in [(-1,'R'),(1,'L')]:
            self.sculpt_arm(s,p)
            if self.pod:
                for h,r in [(1.43,.063),(1.407,.06),(1.075,.045)]:
                    band('c49c55',p+('Arm' if h>1.2 else 'Forearm'),
                         s*(.198 if h>1.2 else .264),h,0 if h>1.2 else -.014,r,r*1.09,.011,24)
            # The wrist band uses a separate material in the original rig.
            for key in ['792b8d','f2acef']:
                if key in surfaces:
                    surfaces.pop(key)
            if self.pod:
                for y in [.932,.95]:
                    band('c9a45d',p+'Hand',s*.273,y,.009,.035,.036,.01)
            chain=['Pelvis',(p+'Thigh',.962,.043),(p+'Shin',.509,.059),(p+'Boot',.104,.041)]
            loft('367b7a' if self.pod else 'f4dfc6',chain,[(y,s*x,z,r,r*1.1) for y,x,z,r in [
                (.975,.088,0,.087),(.892,.094,0,.089),(.747,.101,.006,.078),
                (.61,.106,.015,.057),(.516,.108,.021,.047),(.479,.108,.016,.048),
                (.399,.109,-.002,.056),(.273,.11,-.005,.04),(.148,.111,0,.026),
                (.082,.111,0,.028)]],24)
            loft('1f5556' if self.pod else 'e9c59e',p+'Boot',[
                (.117,s*.111,0,.03,.033),(.067,s*.111,.008,.035,.044),
                (.006,s*.111,.021,.041,.038),(-.059,s*.111,.028,.034,.025),
                (-.077,s*.111,.028,.027,.022)],20)
            if not self.pod:
                for side in [-1,1]:
                    loft('fff2d7',chain,[(y,s*.111+side*x,z,.007,.006) for y,x,z in [
                        (.249,.026,.029),(.212,.003,.038),(.179,-.024,.028),
                        (.145,-.033,.004),(.121,-.026,-.018)]],8)
            for y in [.115,.14,.177]:
                band('c29b56' if self.pod else 'fff0ce',chain,s*.111,y,0,.032,.034,.01)
            bone(p+'Toe',p+'Boot',s*.111,-.077,.028)
            bone(p+'Tip',p+'Digit1_2',s*.274,.732,.023)

    def skirt(self):
        bone('Silk','Pelvis',0,1.078)
        chain=['Pelvis',('Silk',1.023,.047)]
        for j,color in enumerate(['d1b599','f6e3c6']):
            start=len(surfaces[color][0])
            loft(color,chain,[(1.111,0,0,.154,.115),(1.057,0,0,.178,.139),
                (.958,0,0,.241,.206),(.854,0,0,.357,.265),
                (.795+j*.023,0,0,.427,.311)],112)
            for x in surfaces[color][0][start:]:
                a=np.arctan2(x[2],x[0])
                f=max(0,(1.08-x[1])/.31)
                x[1]+=f*(.035*sin(3*a)+.012*cos(16*a)+.037*cos(a))
                x[::2]*=1+f*(.076*sin(16*a+j)+.031*sin(32*a))

    def hair(self):
        loft('c9c3af','Head',[(1.853,0,-.012,.019,.027),(1.842,0,-.014,.067,.077),
            (1.819,0,-.015,.094,.111),(1.783,0,-.021,.111,.128),
            (1.748,0,-.042,.113,.093),(1.689,0,-.063,.093,.067),
            (1.65,0,-.073,.057,.038)],32)
        # Hairline at both temples, wrapping into the moving locks.
        for side in (-1,1):
            for i in range(6):
                x=side*(.089+.003*i)
                loft(['baaf9a','ede1cb','d6cab5'][i%3],'Head',[
                    (1.837,side*.047,-.02,.014,.029),
                    (1.789,x,.055-.017*i,.022,.025),
                    (1.725,x,.034-.019*i,.017,.022),
                    (1.663+.009*i,x*.94,-.025-.015*i,.011,.019),
                    (1.64+.009*i,x*.9,-.086-.01*i,.003,.006)],10)
        # Rest curves run backwards. Each section inherits its parent's
        # rotation and bends with a delay increasing towards the tip.
        for j in range(12):
            parent='Head'
            for k in range(7):
                name=f'Lock{j}_{k}'
                bone(name,parent,.082*cos(j*2.4)+.012*sin(.7*k+j),
                     1.75+.071*sin(j*2.4)-.029*k+.03*sin(.86*k+j),-.024-(.075+.013*cos(j))*k)
                parent=name
            for strand in [-1,0,1]:
                color=['f7edd7','bbae98','ddd4bd'][(j+strand)%3]
                dest=surfaces[color]
                n=8
                for i in range(25):
                    k=min(5,i//4)
                    a,b=f'Lock{j}_{k}',f'Lock{j}_{k+1}'
                    f=i/4-k
                    center=(1-f)*origins[a]+f*origins[b]
                    center[0]+=.012*strand*cos(j+i*.19)
                    center[1]+=.012*strand*sin(j+i*.23)
                    r=(.021 if not strand else .01)*(.98-.94*i/24)
                    start=len(dest[0])
                    for m in range(n):
                        angle=2*pi*m/n
                        radial=np.array([cos(angle),sin(angle),0])
                        dest[0].append(center+r*radial)
                        dest[1].append(radial)
                        dest[2].append([rig.bones[a],rig.bones[b],0,0])
                        dest[3].append([1-f,f,0,0])
                        if i:
                            u,v=start+m,start+(m+1)%n
                            dest[4].extend([u-n,u,v-n,v-n,u,v])

    def anchors(self,poses):
        samples=[]
        for root,q in poses:
            pts=points(root,q)
            samples.append([round(float(v),6) for n in ['Pelvis','RTip','LTip','RToe','Head']
                            for v in pts[n][:2]])
        return {'ballet':samples}

    def embrace(self,side,prefix,spine):
        # Circle of valid elbows for two fixed bone lengths. Choose the
        # outward, slightly low elbow; the two wrists cradle different shins.
        arm,fore,wrist=[origins[prefix+n] for n in ('Arm','Forearm','Hand')]
        shoulder=np.array([0,.955,0])+origins['Spine']-origins['Pelvis']
        shoulder+=angles(.23).apply(origins['Chest']-origins['Spine'])
        shoulder+=spine.apply(arm-origins['Chest'])
        goal=np.array([side*.117,1.155-side*.071,.42+side*.025])
        axis=goal-shoulder
        d=np.linalg.norm(axis)
        axis/=d
        upper,lower=fore-arm,wrist-fore
        a,b=np.linalg.norm(upper),np.linalg.norm(lower)
        assert abs(a-b)<d<a+b
        along=(d*d+a*a-b*b)/(2*d)
        pole=np.array([side,-.63,-.22])
        pole-=axis*np.dot(axis,pole)
        elbow=shoulder+axis*along+pole*np.sqrt(a*a-along*along)/np.linalg.norm(pole)
        def aim(v,w):
            return R.align_vectors(w[None,:],v[None,:])[0]
        first=aim(upper,elbow-shoulder)
        second=aim(first.apply(lower),goal-elbow)*first
        palm=aim(second.apply([0,-1,0]),np.array([-side,-.36,.08]))*second
        return spine.inv()*first,first.inv()*second,second.inv()*palm

    def pose(self,beat):
        a=beat*pi/8
        rot={}
        if self.pod:
            root=[0,.955,0]
            rot.update(Spine=angles(.23),Chest=angles(.21),Neck=angles(-.08),Head=angles(.04,-.16))
            for j in range(12):
                for k in range(7):
                    phase=a-.49*k+.73*sin(j*2.4)
                    rot[f'Lock{j}_{k}']=angles(.108*sin(phase)+.075*cos(2*phase+j),
                                             .075*cos(phase+j*.9),.041*sin(phase+j))
        else:
            m=self.sequence[round(beat*self.samples/16)]
            rot.update(Spine=angles(z=-.48*m['torso']),Chest=angles(z=-.52*m['torso']),
                       Neck=angles(z=.43*m['torso']),Head=angles(.021,-.25+.45*m['head'],-m['head']),
                       Silk=angles(.024*sin(3*a),.152*sin(2*a-.24),-.118-.303*m['cloth']))
        for s,p in [(-1,'R'),(1,'L')]:
            if self.pod:
                rot[p+'Thigh']=angles(-2.27+.085*s)
                rot[p+'Shin']=angles(2.38)
                rot[p+'Boot']=angles(.07)
                rot[p+'Arm'],rot[p+'Forearm'],rot[p+'Hand']=self.embrace(s,p,angles(.44))
            else:
                if s>0:
                    rot[p+'Thigh']=angles(-.08,0,-m['thigh'])
                    rot[p+'Shin']=angles(.12,0,m['thigh']-m['shin'])
                    rot[p+'Boot']=(rot[p+'Thigh']*rot[p+'Shin']).inv()
                else:
                    rot[p+'Thigh']=angles(.08,.11,-m['lift'])
                    rot[p+'Shin']=angles(.13,0,m['lift']-m['shinLift'])
                    rot[p+'Boot']=angles(0,0,-.1)
                elev=m['back'] if s<0 else -m['reach']
                bend=m['backElbow']-m['back'] if s<0 else m['reach']-m['frontElbow']
                wrist=m['backWrist'] if s<0 else m['frontWrist']
                shoulder=.134*elev
                rot[p+'Clavicle']=angles(0,.065*s,s*shoulder)
                # Rotate the upper arm around its own axis before elbow flexion.
                # This keeps the elbow crease oriented toward the open palm.
                axis=origins[p+'Arm']-origins[p+'Forearm']
                roll=1.14+.11*sin(2*a+s)
                rot[p+'Arm']=angles(-.12,0,s*(elev-shoulder-.237)+m['torso'])*R.from_rotvec(
                    s*roll*axis/np.linalg.norm(axis))
                rot[p+'Forearm']=angles(-bend-.087,0,s*.045)
                rot[p+'Hand']=angles(-.083,s*.13,-.73*wrist)
            for j in range(5):
                for k in range(3):
                    curl=.14+.045*j if self.pod else .078+.023*j+.06*sin(a*3+j*.66-.18*k)
                    rot[p+'Digit'+str(j)+'_'+str(k)]=angles(.34 if j==4 else (1.5-j)*(.04 if self.pod else .109) if k==0 else 0,0,-s*curl)
        self.correctives(rot)
        rotations={name:r.as_quat() for name,r in rot.items()}
        if not self.pod:
            root=-points([0,0,0],rotations)['LToe']
        return root,rotations


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('style',choices=['pod','ballet'])
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    performer=Silk(args.style=='pod')
    performer.build()
    model=rig.export(args.style,performer)
    asset=args.style+'.glb'
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/asset).write_bytes(model)
    with zipfile.ZipFile(args.source) as src:
        manifest=json.loads(src.read('manifest.json'))
        assert manifest['id']==('41-alien-chamber' if performer.pod else '77-ballet-light')
        manifest['id']+='-3d'
        manifest['name']+=' 3D'
        manifest['assets'].append(asset)
        with zipfile.ZipFile(args.output/(manifest['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
            for name in src.namelist():
                if name!='manifest.json':
                    dst.writestr(name,src.read(name))
            dst.writestr('manifest.json',json.dumps(manifest,ensure_ascii=False))
            dst.writestr(asset,model)
    print(args.style,len(rig.bones),'bones',sum(len(g[0]) for g in surfaces.values()),'vertices')
