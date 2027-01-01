"""Generate closed, skinned profile busts and articulated swept locks for 54/56."""
from math import sin, cos, pi
from pathlib import Path
import argparse
import json
import zipfile
import numpy as np
from performers import Performer
from silk import angles, points
from wanderer import bone, loft, export, surfaces, bones

# Horizontal contours in the 1536x1024 studio plates: row, left, right, half depth.
SILK=[
 (48,1120,1200,34),(75,1050,1241,101),(126,1006,1286,161),
 (177,953,1336,202),(205,921,1360,217),(228,901,1372,226),
 (245,890,1420,231),(255,885,1444,234),(269,880,1446,237),
 (292,873,1432,239),(307,871,1437,238),(321,867,1456,236),
 (338,863,1463,231),(349,864,1456,227),(359,867,1473,223),
 (372,872,1470,218),(393,882,1490,210),(415,898,1500,197),
 (438,919,1493,173),(454,954,1468,151),(471,1003,1421,124),
 (487,1071,1374,108),(501,1110,1327,83)]
VIOLET=[
 (44,693,806,45),(68,617,886,104),(108,537,947,167),
 (157,494,984,215),(213,473,1012,249),(261,477,1033,261),
 (296,484,1043,262),(321,496,1044,257),(342,476,1043,249),
 (354,454,1041,245),(364,454,1038,240),(377,465,1034,233),
 (392,480,1030,225),(409,484,1023,215),(422,476,1013,210),
 (432,484,1008,205),(442,484,1003,197),(462,493,988,182),
 (495,495,961,169),(515,501,939,154),(520,527,931,146),
 (524,607,924,133),(543,659,903,113),(563,718,870,83)]
class Portrait(Performer):
    def __init__(self,violet):
        super().__init__(False)
        self.violet=violet
        self.source='56-violet-headphones-hero' if violet else '54-silk-echo-hero'
        self.cx=750 if violet else 1170
        self.samples=384
        self.rate=2

    def pos(self,x,y,z=0):
        return np.array([x-self.cx,1024-y,z])/1024

    def surface(self,chain,rows):
        key='@'+self.source
        start=len(surfaces[key][0])
        loft(key,chain,[(1-y/1024,((l+r)/2-self.cx)/1024,0,(r-l)/2048,d/1024)
                        for y,l,r,d in rows],48)
        uv=self.uv.setdefault(key,[])
        for k,(x,y,z) in enumerate(surfaces[key][0][start:]):
            if chain=='Head':
                # Soften the transition from the temple to the nose and jaw.
                theta=k*2*pi/48
                ny=(y-.715)*2.6
                n=np.array([cos(theta),ny,sin(theta)])
                surfaces[key][1][start+k]=n/np.linalg.norm(n)
                if self.violet:
                    # Sculpt the headphone cushion around the tracked ear.
                    dist=np.hypot(1024*x+self.cx-825,1024*(1-y)-358)
                    rim=np.exp(-((dist-99)/19)**2)
                    depth=24*np.clip((129-dist)/46,0,1)+13*rim
                    surfaces[key][0][start+k][2]+=np.sign(z)*depth/1024
            uv.append([(1024*x+self.cx)/1536,min(.912,1-y)])

    def build(self):
        violet=self.violet
        bone('Pelvis',None,0,0)
        bone('Chest','Pelvis',0,.19)
        bone('Neck','Chest',0,.393)
        bone('Head','Neck',0,.562)
        bone('Ear','Head',*self.pos(825,358,267) if violet else self.pos(1138,402,205))
        bone('Eye','Head',*self.pos(558,293,172) if violet else self.pos(1290,246,201))
        # Interpolate the profile without overshooting the nose or lips.
        from scipy.interpolate import PchipInterpolator
        rows=VIOLET if violet else SILK
        yy=np.array([r[0] for r in rows])
        curve=PchipInterpolator(yy,np.array(rows)[:,1:])
        self.surface('Head',[(y,*curve(y)) for y in np.unique(np.r_[yy,(yy[1:]+yy[:-1])/2])])
        for side,key in [(-1,'Near'),(1,'Far')]:
            bone(key+'Clavicle','Chest',*self.pos(self.cx,682 if violet else 735,side*72))
        bone('Drape','Chest',*self.pos(905,659,116) if violet else self.pos(1290,757,104))
        self.surface(['Head',('Neck',.51,.07),('Chest',.349,.08)],[
          (398,632,846,100),(486,596,845,135),(544,617,855,128),
          (596,647,857,130),(661,656,879,133),(711,651,877,125)] if violet else [
          (378,1045,1325,104),(446,1031,1370,135),(506,1053,1367,140),
          (612,1061,1345,133),(703,1071,1336,134),(770,1060,1347,139)])
        torso=len(surfaces['@'+self.source][0])
        self.surface(['Chest',('Pelvis',.12,.12)],[
          (559,728,850,67),(582,657,875,141),(607,609,901,178),
          (634,632,984,196),(650,615,1035,213),(681,557,1089,236),
          (704,511,1111,251),(729,503,1118,272),(760,502,1101,301),
          (835,495,1140,352),(905,464,1100,378),(1052,460,1063,380)] if violet else [
          (654,1097,1283,109),(686,1055,1358,161),(735,975,1374,181),
          (783,884,1370,228),(842,789,1460,293),(905,747,1496,359),(1072,752,1464,371)])
        xyz,_,indices,weights,_=surfaces['@'+self.source]
        for i in range(torso,len(xyz)):
            x,y,z=xyz[i]
            side='Near' if z<0 else 'Far'
            # Blend the shoulders into the stationary lower edge of the fabric.
            lift=min(1,abs(z)/.23)*max(0,1-abs(y-.20)/.19)
            fold=max(0,1-abs(y-.258)/.16)*min(1,max(0,(x+.12)/.25))
            w=.68*lift
            f=.66*fold*(1-w)
            indices[i][2:]=[bones[side+'Clavicle'],bones['Drape']]
            weights[i]=[v*(1-w-f) for v in weights[i][:2]]+[w,f]
        for j in range(16):
            self.lock(j)

    def lock(self,j):
        # Elliptical tubular sections follow a travelling curved centre line.
        v=self.violet
        sign=1 if v else -1
        def path(f):
            x=(817 if v else 1112)+sign*f*(409+85*sin(j*2.4) if v else 545+102*sin(j*2.4))
            y=(117+20*j if v else 140+18*j)+f*(58+9*j if v else 155+21*j)
            y+=f*(43*sin(7*f+j*.89)+21*cos(f*12+j))
            if v:
                # Long swept locks have a shared wind direction, distinct curvature.
                x+=f*(27+28*sin(j*1.33))
                y+=f*(16*cos(j*1.6)+11*sin(9*f+j)-39)
            if not v:
                # Fill the nape with shorter underlayers and feather the ends.
                x+=f*(32+33*sin(j*1.87))
                y+=f*(18*sin(10*f+j*.81)+29*cos(j*.82))
            z=f*(144*cos(j*2.1)+52*sin(f*6+j))
            if v:
                z=236*sin(pi*f)
                z+=f*(45*cos(j*2.1)+32*sin(f*6+j))
                y+=23*sin(f*pi)*sin(j*2.2)
            else:
                # Guide the near locks out over the temple rather than through it.
                z+=184*sin(pi*f)**2*(.5+.5*cos(j*1.92))
                y+=38*sin(pi*f)*sin(1.36*j)
            return self.pos(x,y,z)
        for k in range(7):
            bone(f'Lock{j}_{k}','Head' if k==0 else f'Lock{j}_{k-1}',*path(k/6))
        key='@'+self.source
        xyz,norm,idx,w,tri=surfaces[key]
        uv=self.uv[key]
        steps=36
        for i in range(steps+1):
            f=i/steps
            tangent=path(f+.001)-path(f-.001)
            tangent/=np.linalg.norm(tangent)
            a=np.cross(tangent,[0,0,1])
            a/=np.linalg.norm(a)
            b=np.cross(tangent,a)
            radius=(.041+.012*cos(j))*(1-f**1.7)+.0004
            if not v:
                radius=(.042+.009*cos(j*1.74))*(1-f**1.63)+.00035
            k=min(int(f*6),5)
            t=f*6-k
            base=len(xyz)
            for m in range(8):
                theta=m*pi/4
                n=a*cos(theta)+b*sin(theta)
                xyz.append(path(f)+radius*(a*cos(theta)+.73*b*sin(theta)))
                norm.append(n)
                # Reuse different streaks from the source hair, following each
                # curve from its buried root to its tapered tip.
                if v:
                    tx=917+145*f
                    ty=136+13*j+106*f+22*sin(j*2.7)+17*cos(theta)+8*sin(j+f*7)
                else:
                    tx=1081-259*f
                    ty=201+160*f+46*sin(j*2.7)+48*cos(theta)
                    ty+=24*sin(j+f*8)
                blend=max(0,min(1,(f-.23)/.4))
                blend=blend*blend*(3-2*blend)
                x,y,_=xyz[-1]
                tx=(1-blend)*(1024*x+self.cx)+blend*tx
                ty=(1-blend)*1024*(1-y)+blend*ty
                uv.append([tx/1536,ty/1024])
                idx.append([bones[f'Lock{j}_{k}'],bones[f'Lock{j}_{k+1}'],0,0])
                w.append([1-t,t,0,0])
                if i:
                    u=base+m
                    q=base+(m+1)%8
                    tri.extend([u-8,q-8,u,q-8,q,u])
            if i in (0,steps):
                for m in range(1,7):
                    cap=[base,base+m,base+m+1]
                    tri.extend(cap if i else cap[::-1])

        # Fine flyaways are attached to the same two adjacent guide bones.
        for strand in (-1,1):
            for i in range(25):
                f=i/24
                center=path(f)
                center[1]+=strand*(.013+.018*sin(f*8+j+strand))*(.65+.35*f)
                center[2]+=.019*sin(j+strand+f*3)
                k=min(int(f*6),5)
                t=f*6-k
                base=len(xyz)
                for m in range(4):
                    theta=m*pi/2
                    n=np.array([0,cos(theta),sin(theta)])
                    xyz.append(center+n*(.0023*(1-f)+.00032))
                    norm.append(n)
                    if v:
                        uv.append([(944+125*f)/1536,(105+100*f+19*sin(j))/1024])
                    else:
                        uv.append([(1070-240*f)/1536,(176+141*f+32*sin(j))/1024])
                    idx.append([bones[f'Lock{j}_{k}'],bones[f'Lock{j}_{k+1}'],0,0])
                    w.append([1-t,t,0,0])
                    if i:
                        u=base+m
                        q=base+(m+1)%4
                        tri.extend([u-4,q-4,u,q-4,q,u])
    def pose(self,beat):
        a=beat*pi/8
        s=1 if self.violet else -1
        rot={'Chest':angles(.008*cos(2*a),.025*sin(a),.013*sin(2*a)),
             'Neck':angles(0,.029*sin(a-.28),.021*cos(2*a-.2)),
             'Head':angles(.017*sin(3*a),.075*sin(a-.56),s*.052*cos(2*a-.53))}
        breath=.034*sin(2*a-.24)+.007*sin(4*a)
        rot['NearClavicle']=angles(breath,0,-.012*cos(2*a))
        rot['FarClavicle']=angles(-breath,0,-.014*cos(2*a-.19))
        rot['Drape']=angles(.018*sin(2*a-.5),.028*sin(3*a),.022*sin(2*a-.6))
        for j in range(16):
            for k in range(7):
                if self.violet:
                    phase=3*a-.58*k-.13*j
                    gust=(.23+.16*k)*(.76+.24*sin(2*a-.4))
                    q=angles(.012*sin(phase),.028*gust*cos(phase),
                             gust*(.064*sin(phase)+.027*cos(5*a-.83*k-.22*j)))
                else:
                    phase=a*3-k*.69+j*.32
                    # Little movement at the scalp, delayed response at the tips.
                    delay=.54*k+.11*j
                    wind=(.29+.16*k)*(.77+.23*cos(a-j*.08))
                    q=angles(.016*sin(phase),.032*wind*cos(3*a-delay),
                             wind*(.071*sin(3*a-delay)+.027*sin(5*a-1.36*delay)))
                rot[f'Lock{j}_{k}']=q
        return [0,0,0],{n:r.as_quat() for n,r in rot.items()}

    def anchors(self,poses):
        return {'profilePoints':[[round(float(x),7) for n in ['Ear','Eye'] for x in pts[n][:2]]
                for pts in (points(root,q) for root,q in poses)]}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('preset',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    with zipfile.ZipFile(args.preset) as src:
        m=json.loads(src.read('manifest.json'))
        name={'54-silk-echo':'silkprofile','56-violet-headphones':'violetprofile'}[m['id']]
        actor=Portrait(name=='violetprofile')
        actor.build()
        model=export(name,actor)
        args.output.mkdir(exist_ok=True,parents=True)
        asset=name+'.glb'
        (args.output/asset).write_bytes(model)
        m['id']+='-3d'
        m['name']+=' 3D'
        m['assets'].append(asset)
        with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dest:
            for key in src.namelist():
                if key!='manifest.json':
                    dest.writestr(key,src.read(key))
            dest.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
            dest.writestr(asset,model)
        print(name,len(bones),len(model))
