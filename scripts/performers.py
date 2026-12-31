"""Build the two experimental dance presets using local SonoMotion artwork."""
import argparse
import io
import json
from math import pi, sin, cos, atan2, hypot, acos
from pathlib import Path
import zipfile

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as R

import wanderer as rig
from wanderer import ROOT, band, loft, origins, bone, surfaces


class Performer:
    def __init__(self, santa):
        self.santa = santa
        self.rate = 1.44 if santa else 1.55
        self.textures = {}
        self.uv = {}
        self.source = 'santa-dance' if santa else 'dance-star'
        self.skin = 'd29779' if santa else 'e5a284'
        self.fabric = '7e1021' if santa else '803699'
        self.glove = '22202b' if santa else self.skin

    def material(self, key, doc, data, mat):
        name = key[1:]
        if name not in self.textures:
            stream = io.BytesIO()
            with Image.open(ROOT / 'web' / (name+'.webp')) as im:
                im.convert('RGB').save(stream, 'PNG')
            buf = stream.getvalue()
            slot = len(doc['bufferViews'])
            doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(buf)))
            data.extend(buf)
            data.extend(bytes(-len(data)%4))
            self.textures[name] = len(doc.setdefault('images', []))
            doc['images'].append(dict(bufferView=slot,mimeType='image/png'))
            doc.setdefault('textures', []).append(dict(source=self.textures[name]))
        mat['pbrMetallicRoughness']['baseColorTexture'] = dict(index=self.textures[name])
        return self.uv[key]

    def wrap(self, image, chain, rows, back, n=32):
        # Project only the front hemisphere. The back shares the same
        # positions and skin weights but has its own material.
        key = '@'+image
        width,height = {'film-doll-mid':(768,339),'film-doll-bass':(768,336),'film-doll-high':(768,335),'neon-hex-dj':(1440,960),'chrome-dj-art':(1440,960),'live-dj':(356,780),'77-ballet-light-rig':(1200,900),'pod-face':(446,500),'santa-dance':(389,780),'dance-star':(395,780),
                        'santa-sleeve':(202,680),'dance-leg':(199,680)}[image]
        uv = self.uv.setdefault(key, [])
        temp = 'unbound'
        loft(temp,chain,[r[:5] for r in rows],n)
        geom = surfaces.pop(temp)
        for front,color in [(True,key),(False,back)]:
            dst = surfaces[color]
            mapping = {}
            for i in range(0,len(geom[4]),3):
                tri = geom[4][i:i+3]
                if (sum(sin(2*pi*(k%n)/n) for k in tri)>0)!=front:
                    continue
                for k in tri:
                    if k not in mapping:
                        mapping[k]=len(dst[0])
                        for j in range(4):
                            dst[j].append(geom[j][k])
                        if front:
                            y,cx,radius = rows[k//n][5:]
                            uv.append([(cx+radius*cos(2*pi*(k%n)/n))/width,y/height])
                    dst[4].append(mapping[k])

    def build(self):
        rig.build()
        surfaces.clear()
        santa = self.santa
        torso = ['Chest',('Spine',1.31,.135),('Pelvis',1.06,.085)]
        loft(self.skin,'Neck',[(1.65,0,.02,.069,.068),(1.598,0,.017,.054,.058),
            (1.557,0,.012,.053,.061),(1.511,0,0,.085,.075)],24)
        if santa:
            rows=[(1.556,.117,.114,218,195,67),(1.512,.213,.157,263,193,135),
                  (1.452,.264,.18,302,192,142),(1.338,.255,.21,389,193,147),
                  (1.204,.251,.216,510,194,140),(1.114,.237,.205,578,193,137),
                  (1.04,.244,.20,650,190,142),(.937,.276,.216,727,190,162),
                  (.88,.255,.20,751,191,125)]
            band('32191e',torso,0,1.081,0,.248,.213,.073,32)
            band('d2a048',torso,0,1.081,.211,.051,.012,.067,12)
            band('2d2025',torso,0,1.081,.221,.033,.009,.044,12)
        else:
            rows=[(1.557,.077,.064,233,193,40),(1.518,.153,.086,284,190,98),
                  (1.48,.185,.103,310,192,106),(1.4,.171,.123,362,192,110),
                  (1.334,.169,.125,418,192,126),(1.242,.137,.098,476,192,94),
                  (1.169,.124,.093,531,194,84),(1.088,.151,.111,584,193,97),
                  (1.04,.176,.121,623,194,117)]
            band(self.skin,torso,0,1.167,0,.128,.093,.16,32)
            bone('Skirt','Pelvis',0,1.07)
            self.wrap(self.source,['Pelvis',('Skirt',1.018,.05)],[
                (1.085,0,0,.163,.118,586,192,98),(1.037,0,0,.182,.128,621,192,113),
                (.967,0,0,.22,.151,666,192,135),(.841,0,0,.268,.184,730,193,141)],
                '5f267b',40)
            band('cb81ef','Skirt',0,.844,0,.269,.186,.009,40)
        self.wrap(self.source,torso,[(y,0,0,x,z,v,c,r) for y,x,z,v,c,r in rows],self.fabric,40)
        self.head()
        for sign,prefix in [(-1,'R'),(1,'L')]:
            self.arm(sign,prefix)
            self.leg(sign,prefix)

    def head(self):
        if self.santa:
            rows=[(1.844,.04,.07,60,192,49),(1.807,.121,.127,95,193,100),
                  (1.747,.129,.139,127,195,88),(1.69,.124,.144,164,194,84),
                  (1.622,.114,.157,207,193,79),(1.555,.099,.164,244,193,57),
                  (1.475,.042,.06,266,193,27)]
            loft('961b2d','Head',[(1.911,-.067,-.02,.045,.046),
                (1.892,-.031,-.018,.1,.09),(1.823,0,.01,.14,.133)],32)
            band('ffebd8','Head',0,1.819,.015,.144,.157,.038,32)
            bone('Tassel','Head',-.082,1.88,0)
            loft('a51b2b','Tassel',[(1.917,-.068,-.015,.043,.051),
                 (1.873,-.136,-.02,.051,.048),(1.749,-.217,-.018,.02,.019)])
            band('fff4df','Tassel',-.218,1.731,-.018,.04,.043,.079)
            for s in [-1,1]:
                band('24202b','Head',s*.135,1.718,.013,.03,.065,.132)
                band('d89f4a','Head',s*.162,1.718,.013,.01,.049,.097)
        else:
            rows=[(1.842,.037,.051,12,192,28),(1.811,.092,.101,37,192,65),
                  (1.754,.106,.12,82,191,95),(1.702,.103,.121,126,190,88),
                  (1.656,.086,.11,160,190,71),(1.61,.047,.084,179,190,43)]
            bone('Hair','Head',0,1.735,-.043)
            hair=['Head',('Hair',1.711,.069)]
            loft('61396d',hair,[(1.848,0,-.023,.046,.05),(1.816,0,-.047,.099,.081),
                (1.751,0,-.064,.111,.087),(1.608,0,-.066,.137,.071),
                (1.574,0,-.075,.122,.057)],32)
            for s in [-1,1]:
                for k in range(6):
                    z=.056-.021*k
                    x=s*(.096+.004*k)
                    loft(['b885c9','875f9d','76538b'][k%3],hair,[
                        (1.83,s*.042,z*.28,.019,.023),(1.766,x,z,.017,.026),
                        (1.66,x*1.09,z,.018,.025),(1.587+.005*k,x*1.22,z-.008,.009,.015)],10)
        self.wrap(self.source,'Head',[(y,0,.025,x,z,v,c,r) for y,x,z,v,c,r in rows],
                  'f4e3d0' if self.santa else '643762',40)

    def arm(self,s,p,*,covered=False,custom_hand=False):
        santa=self.santa
        chain=[p+'Clavicle',(p+'Arm',1.483,.056),(p+'Forearm',1.165,.067),(p+'Hand',.912,.026)]
        # Round the deltoid in the rotating arm frame. The clavicle moves
        # its socket, while the upper arm keeps the cap volume.
        rows=[(1.53,.207,0,.026,26),(1.507,.216,0,.052,57),(1.467,.222,0,.062,82),
              (1.412,.231,0,.054,116),(1.31,.246,-.013,.046,195),
              (1.191,.256,-.02,.036,268),(1.166,.26,-.021,.037,293),
              (1.138,.261,-.018,.041,321),(1.08,.265,-.013,.043,358),
              (.986,.272,.001,.032,421),(.906,.273,.009,.024,491)]
        if not santa:
            # Seat the joint under the strap. Compensate the child offset
            # so the elbow and fingers retain their rest positions.
            origins[p+'Arm'][0]=s*.172
            rig.nodes[rig.bones[p+'Arm']]['translation'][0]-=s*.043
            rig.nodes[rig.bones[p+'Forearm']]['translation'][0]+=s*.043
            chain=chain[1:]
            chain[0]=p+'Arm'
            rows=[(1.544,.173,0,.009,0),(1.537,.173,0,.032,0),
                  (1.522,.176,0,.052,0),(1.5,.178,0,.063,0),
                  (1.468,.184,0,.065,0),(1.427,.198,0,.058,0),
                  (1.377,.211,0,.051,0),(1.31,.229,-.011,.046,0)]+rows[5:]
        if santa:
            self.wrap('santa-sleeve',chain,[(y,s*x,z,r*1.65+.009,r*1.73+.01,v,98,50)
                       for y,x,z,r,v in rows],self.fabric,24)
            band('ffedd5',chain,s*.273,.929,.007,.073,.075,.093)
        else:
            if not covered:
                loft(self.skin,chain,[(y,s*x,z,r,r*1.08) for y,x,z,r,_ in rows],24)
            band('792b8d',chain,s*.273,.94,.005,.034,.034,.042)
            band('f2acef',chain,s*.273,.952,.005,.035,.035,.007)
        if custom_hand:
            return
        hand=p+'Hand'
        band(self.glove,hand,s*.273,.86,.013,.029 if santa else .021,.05,.109)
        for j in range(5):
            for k in range(3):
                digit=p+'Digit'+str(j)+'_'+str(k)
                x,y,z=origins[digit]
                d=[.077,.085,.079,.065,.068][j]*[.45,.32,.23][k]
                r=.012 if santa else .0096
                band(self.glove,digit,x,y-d/2,z,r,r,d+.006,8)

    def leg(self,s,p):
        chain=['Pelvis',(p+'Thigh',.943,.055),(p+'Shin',.509,.07),(p+'Boot',.105,.044)]
        rows=[(.981,.091,0,.087,33),(.839,.094,0,.087,88),(.671,.103,.01,.067,177),
              (.542,.108,.019,.049,254),(.501,.108,.02,.05,286),
              (.398,.109,.004,.056,354),(.277,.11,-.008,.041,448),(.149,.111,0,.029,539)]
        if self.santa:
            loft('771225',chain,[(y,s*x,z,r+.019,r+.027) for y,x,z,r,v in rows])
        else:
            self.wrap('dance-leg',chain,[(y,s*x,z,r,r*1.12,v,89,28) for y,x,z,r,v in rows],
                      '53205a',24)
        color='231c25' if self.santa else 'b4aacd'
        loft(color,p+'Boot',[(.173,s*.111,0,.044,.051),(.145,s*.111,0,.048,.059),
            (.107,s*.111,0,.047,.061),(.067,s*.111,.017,.055,.074)],20)
        if not self.santa:
            band('8b51ae',p+'Boot',s*.111,.15,0,.05,.06,.013)
            for i in range(3):
                band('fee2ff',p+'Boot',s*.111,.115-i*.01,.059+.014*i,.034,.008,.007,10)
        band(color,p+'Boot',s*.111,.055,.046,.062,.124,.087,24)
        band('261c28' if self.santa else 'ed9ee6',p+'Boot',s*.111,.013,.046,.064,.129,.026,24)

    @staticmethod
    def lift(beat,s):
        return max(0,-sin((beat+(2 if s<0 else 0))*pi/2))**2

    def pose(self,beat):
        santa=self.santa
        b=pi*beat
        swing=sin(b/2)
        # Move over the loaded foot before lifting the opposite one.
        shift=(.058 if santa else .089)*swing
        drop=.032+.012*cos(2*b-.6)+.004*sin(b)
        root=[shift,.955-drop,0]
        rot={'Spine':[-.06+.048*cos(2*b-.38),.16*sin(b/2-.18),shift*.76],
             'Chest':[.061,.145*sin(b/2-.64),shift*1.07],
             'Neck':[.045*cos(2*b-.6),-.09*swing,0],
             'Head':[.072*sin(b-.86),.32*sin(b/4-.51),.074*cos(b/2-.36)]}
        if santa:
            rot['Tassel']=[.21*sin(b-.75),0,.28*cos(b/2-1.2)]
        else:
            rot['Hair']=[.095*sin(b-.93),.18*cos(b/4-.8),.144*sin(b/2-1.18)]
            rot['Skirt']=[.03*sin(b),.12*cos(b/2-.6),-.069*sin(b/2-.61)]
        for s,p in [(-1,'R'),(1,'L')]:
            lift=self.lift(beat,s)
            dx=s*.009-shift+s*(.046 if santa else .108)*(1-lift)
            dy=.855-drop-(.058 if santa else .108)*lift
            dz=lift*(.086+.062*cos(b/4))
            a,d=hypot(.431,.02,.006),hypot(.424,.02,.003)
            dist=hypot(dx,dy,dz)
            assert abs(a-d)<dist<a+d
            bend=acos((dist*dist-a*a-d*d)/(2*a*d))
            pitch=-atan2(dz,hypot(dx,dy))-atan2(d*sin(bend),a+d*cos(bend))
            upper=R.from_euler('ZX',[atan2(dx,dy),pitch])
            lower=upper*R.from_euler('x',bend)
            def bind(x,y,z):
                return R.from_euler('ZX',[atan2(x,-y),-atan2(z,hypot(x,y))])
            thigh=upper*bind(s*.006,-.431,.02).inv()
            shin=lower*bind(s*.003,-.424,-.02).inv()
            rot[p+'Thigh']=thigh
            rot[p+'Shin']=thigh.inv()*shin
            rot[p+'Boot']=shin.inv()*R.from_euler('x',.21*lift)
            q=b/2+(pi if s<0 else 0)
            if santa:
                pump=.5+.5*sin(q)
                raise_arm=.38+.66*pump+.22*sin(b/4)
                forward=.24+.35*pump
                flex=1.01+.39*cos(q-.53)+.22*sin(b)
                twist=.38+.64*sin(q-.54)+.31*sin(b/4)
                # Alternate a diagonal salute and an inward fist pump.
                accent=(.5+.5*cos(b/4-s*.77))**3
                raise_arm+=.52*accent
                twist+=.4*accent
            else:
                reach=(.5+.5*sin(q-.52))*(.74+.26*cos(b/8))
                raise_arm=.28+2.09*reach+.33*(1-cos(b/4))
                forward=.16+.16*cos(q+.7)
                # A lifted forearm, a wide sweep, then an inward curl.
                curl=(.5+.5*cos(b/4+.4))**2
                fan=(.5+.5*sin(q+.4))**2
                flex=.31+.8*curl+.52*fan
                twist=(.81+.26*cos(q-.6))*cos(b/4-.38)
                raise_arm-=.48*curl+.22*fan
            rot[p+'Clavicle']=[0,.045*sin(q),s*.155*raise_arm]
            # Rotate about the actual humerus axis, preserving elbow position.
            axis=origins[p+'Arm']-origins[p+'Forearm']
            rot[p+'Arm']=R.from_euler('ZX',[s*.845*raise_arm,-forward])*R.from_rotvec(
                axis*(s*twist/np.linalg.norm(axis)))
            rot[p+'Forearm']=R.from_euler('xz',[-flex,s*.13*sin(q-.6)])
            rot[p+'Hand']=[.16*sin(q-1),s*(.4+.18*sin(b/2)),s*.13*cos(q)]
            for j in range(5):
                for k in range(3):
                    curl=(.52 if santa else .18)+.106*sin(q-.19*j-.1*k)
                    rot[p+'Digit'+str(j)+'_'+str(k)]=[.34 if j==4 else 0,0,-s*curl]
        return root,{n:(v if isinstance(v,R) else R.from_euler('xyz',v)).as_quat() for n,v in rot.items()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('style',choices=['santa','dancer'])
    parser.add_argument('output',type=Path)
    parser.add_argument('--source',type=Path,required=True)
    args=parser.parse_args()
    performer=Performer(args.style=='santa')
    performer.build()
    model=rig.export(args.style,performer)
    args.output.mkdir(exist_ok=True,parents=True)
    asset=args.style+'.glb'
    (args.output/asset).write_bytes(model)
    with zipfile.ZipFile(args.source) as src:
        manifest=json.loads(src.read('manifest.json'))
        assert manifest['id']==('39-santa-beat' if performer.santa else '43-neon-dance')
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
