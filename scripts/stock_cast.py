"""Build one skinned GLB per process from the three SonoMotion portrait studies.

python scripts/stock_cast.py winter 03-Winter.png
python scripts/stock_cast.py santa 14-Santa.png
python scripts/stock_cast.py dancer 17-Dancer.png
The front UV guides below are in half-resolution pixels of the original PNGs.
"""
import argparse
import subprocess
from math import cos, pi, sin
from pathlib import Path

import wanderer as rig
from wanderer import ROOT, bone, loft, band, surfaces
from performers import Performer
from silk import angles


class StockActor(Performer):
    def material(self, key, doc, data, mat):
        if key != '@portrait':
            return super().material(key, doc, data, mat)
        buf = subprocess.check_output(['convert', str(self.photo), '-resize', '1024x1024>',
                                       '-strip', '-quality', '95', 'jpeg:-'])
        view = len(doc['bufferViews'])
        doc['bufferViews'].append(dict(buffer=0, byteOffset=len(data), byteLength=len(buf)))
        data.extend(buf)
        data.extend(bytes(-len(data) % 4))
        images = doc.setdefault('images', [])
        images.append(dict(bufferView=view, mimeType='image/jpeg'))
        tex = doc.setdefault('textures', [])
        tex.append(dict(source=len(images)-1))
        mat['pbrMetallicRoughness']['baseColorTexture'] = dict(index=len(tex)-1)
        return self.uv[key]

    def skin_photo(self, chain, rings, back):
        # Reuse the split-front projection with normalized coordinates.
        w,h = self.frame
        alias = '@dance-star'
        prior = len(surfaces[alias][0])
        super().wrap('dance-star',chain,[(*r[:5],r[5]*780/h,r[6]*395/w,r[7]*395/w)
                                         for r in rings],back,40)
        assert not prior
        src = surfaces.pop(alias)
        target = surfaces['@portrait']
        base = len(target[0])
        for i in range(4):
            target[i].extend(src[i])
        target[4].extend(k+base for k in src[4])
        self.uv.setdefault('@portrait', []).extend(self.uv.pop(alias))


class Stage(StockActor):
    frame = (512,768)

    def build(self):
        rig.build()
        surfaces.clear()
        torso=['Chest',('Spine',1.31,.135),('Pelvis',1.06,.085)]
        loft(self.skin,'Neck',[(1.66,0,0,.061,.059),(1.59,0,0,.05,.054),
                               (1.542,0,0,.06,.059),(1.503,0,0,.085,.074)],24)
        if self.santa:
            rows=[(1.56,.11,.11,137,52),(1.53,.184,.146,149,79),
                  (1.48,.245,.179,173,85),(1.41,.259,.193,204,86),
                  (1.32,.251,.212,239,85),(1.20,.242,.218,276,82),
                  (1.17,.239,.216,283,81),(1.09,.234,.215,315,78),
                  (.986,.263,.213,356,97),(.88,.291,.21,408,112)]
            center=246
            band('d8a654',torso,0,1.13,.216,.052,.011,.089,24)
            band('27181b',torso,0,1.13,.226,.041,.008,.07,24)
        else:
            bone('Skirt','Pelvis',0,1.07)
            self.skin='d9957b'
            self.glove=self.skin
            rows=[(1.56,.069,.061,120,28),(1.534,.097,.074,134,38),
                  (1.507,.147,.089,148,49),(1.47,.164,.108,166,54),
                  (1.42,.174,.126,185,55),(1.37,.167,.127,202,54),
                  (1.305,.145,.115,222,48),(1.227,.123,.098,250,43),
                  (1.17,.122,.099,267,43),(1.10,.148,.112,292,52),
                  (1.035,.176,.121,321,63),(.973,.187,.124,346,69),
                  (.915,.177,.115,365,68),(.88,.136,.095,368,64)]
            center=252
        self.skin_photo(torso,[(y,0,0,w,d,v,center,r) for y,w,d,v,r in rows],self.fabric)
        self.head()
        for s,p in [(-1,'R'),(1,'L')]:
            if self.santa:
                self.arm(s,p,custom_hand=True)
                self.hand_mesh(s,p)
            else:
                self.sculpt_arm(s,p)
            self.leg(s,p)
            if not self.santa:
                # Stitch the reflective sneaker panels around the existing soles.
                self.skin_photo(p+'Boot',[(y,s*.111,z,w,d,v,249+s*91,r)
                    for y,z,w,d,v,r in [(.168,.001,.045,.054,636,9),
                    (.141,.001,.05,.063,646,11),(.106,.002,.048,.066,658,12),
                    (.073,.034,.057,.108,677,14),(.049,.046,.063,.127,688,16),
                    (.025,.046,.063,.129,696,17)]],'a580b0')

    def head(self):
        if self.santa:
            rows=[(1.925,.013,.024,7,235,9),(1.898,.078,.078,15,236,23),
                  (1.856,.118,.123,32,243,36),(1.81,.135,.142,47,246,43),
                  (1.77,.132,.148,60,246,45),(1.731,.13,.156,75,246,46),
                  (1.706,.137,.169,86,246,49),(1.654,.146,.176,103,246,54),
                  (1.605,.145,.178,122,246,57),(1.553,.123,.166,141,246,51),
                  (1.501,.07,.126,155,246,30),(1.476,.018,.079,161,246,10)]
            bone('Tassel','Head',-.075,1.87)
            self.skin_photo('Tassel',[(1.9,-.045,.004,.036,.042,20,213,9),
                (1.858,-.121,.015,.034,.046,39,191,9),
                (1.78,-.162,.025,.022,.032,69,174,6),
                (1.711,-.18,.033,.015,.016,87,171,4)],'761022')
            self.skin_photo('Tassel',[(1.754-.102*q,-.19,.057,.053*r,.054*r,
                        84+32*q,166,15*r) for q,r in [(0,.12),(.12,.65),(.32,.94),
                        (.5,1),(.7,.92),(.91,.55),(1,.12)]],'f1dbc2')
            for s in (-1,1):
                loft('241e25','Head',[(1.731+.07*cos(a*pi/12),s*.133,.018,
                    .026*max(.1,sin(a*pi/12)),.058*max(.1,sin(a*pi/12))) for a in range(13)],20)
        else:
            rows=[(1.851,.014,.023,12,252,9),(1.836,.061,.069,18,252,19),
                  (1.802,.093,.102,34,252,30),(1.747,.102,.119,53,252,33),
                  (1.723,.10,.118,63,252,33),(1.697,.096,.12,74,252,30),
                  (1.67,.086,.115,85,252,26),(1.64,.066,.101,97,252,19),
                  (1.623,.035,.084,103,252,10),(1.616,.013,.064,105,252,5)]
            bone('Hair','Head',0,1.735,-.043)
            hair=['Head',('Hair',1.724,.093)]
            loft('26192d',hair,[(1.85,0,-.014,.025,.04),(1.813,0,-.04,.096,.092),
                (1.733,0,-.063,.123,.089),(1.618,0,-.068,.134,.068),
                (1.594,0,-.067,.104,.055)],32)
            for s in (-1,1):
                for j in range(4):
                    self.skin_photo(hair,[(y,s*x,z-.033*j,r,r*1.13,v,252+s*dx,dr)
                        for y,x,z,r,v,dx,dr in [(1.834,.042,.038,.013,19,16,4),
                        (1.795,.092,.069,.023,36,32,6),(1.735,.103,.074,.019,58,38,6),
                        (1.657,.116,.054,.025,87,42,7),(1.61,.108,.038,.018,107,40,6),
                        (1.585,.08,.022,.004,114,36,2)]],'241525')
        self.skin_photo('Head',[(y,0,.022,x,z,v,c,r) for y,x,z,v,c,r in rows],
                        'f2ddd0' if self.santa else '281728')

    def hand_mesh(self,s,p):
        # Enlarge the glove and its complete finger hierarchy about the wrist.
        key=self.glove
        first=len(surfaces[key][0])
        super().hand_mesh(s,p)
        wrist=rig.origins[p+'Hand']
        scale=[1.32,1.18,1.25] if self.santa else [1.04,1.04,1.05]
        for i in range(first,len(surfaces[key][0])):
            point=surfaces[key][0][i]
            surfaces[key][0][i]=wrist+(point-wrist)*scale
        for name in rig.bones:
            if name.startswith(p+'Digit'):
                node=rig.nodes[rig.bones[name]]
                node['translation']=[a*b for a,b in zip(node['translation'],scale)]
                rig.origins[name]=wrist+(rig.origins[name]-wrist)*scale

    @staticmethod
    def lift(beat,s):
        # Alternate a full step, a toe tap and a delayed lift. The stance
        # intervals do not overlap, and the offline foot-light track uses this curve.
        phase=(beat+(2 if s<0 else 0))%16
        index=int(phase//4)
        u=(phase%4-2)/2
        if u<=0:
            return 0.
        height=[.98,.47,.85,.65][(index+(s<0))%4]
        return height*sin(pi*(u+.095*sin(2*pi*u)*sin(index*1.7+s)))**2

    def wrap(self,image,chain,rows,back,n=32):
        if image=='santa-sleeve':
            key='@santa-sleeve'
            loft(key,chain,[r[:5] for r in rows],n)
            uv=self.uv.setdefault(key,[])
            for row in rows:
                for k in range(n):
                    uv.append([(row[6]+row[7]*cos(2*pi*k/n))/202,row[5]/680])
            return
        if image!='dance-leg':
            return super().wrap(image,chain,rows,back,n)
        s=1 if rows[0][1]>0 else -1
        paths=[(350,41,31),(398,46,32),(461,54,24),(502,70,19),
               (516,72,18),(543,77,19),(582,84,14),(629,90,10)]
        self.skin_photo(chain,[(*row[:5],v,249+s*dx,r)
                               for row,(v,dx,r) in zip(rows,paths)],back)


class Winter(StockActor):
    frame = (768,512)
    samples = 128

    def build(self):
        bone('Pelvis',None,0,0)
        bone('Chest','Pelvis',0,.25)
        bone('Neck','Chest',0,.497)
        bone('Head','Neck',0,.61)
        bone('Nape','Head',0,.609)
        bone('Tassel','Head',-.087,.87,.065)

        def part(name,rows,color):
            self.skin_photo(name,[((438-v)/455,(x-371)/455,z/455,w/455,d/455,
                                   v,x,r) for v,x,z,w,d,r in rows],color)
        part('Chest',[(206,371,0,107,79,100),(237,371,0,155,105,145),
             (265,371,0,182,138,162),(318,371,0,174,142,160),
             (396,371,0,150,137,135),(467,371,0,144,138,125),
             (506,371,0,157,145,132)],'6b0b1d')
        for s,id in [(-1,'R'),(1,'L')]:
            bone(id+'Shoulder','Chest',s*.32,.375)
            part(id+'Shoulder',[(v,371+s*x,z,w,d,r) for v,x,z,w,d,r in [
                (243,146,0,22,40,17),(264,158,0,32,67,27),(304,177,-2,47,84,38),
                (350,197,-4,51,89,45),(393,202,-7,58,90,49),
                (461,212,-10,62,96,46),(501,216,-13,67,98,47)]],'74051a')
        part('Chest',[(166,372,0,87,100,78),(188,372,0,126,133,113),
              (213,372,0,167,148,154),(239,372,0,197,163,179),
              (248,372,0,201,163,184),(261,372,0,181,158,108),
              (269,372,0,139,147,36)],'d8c5ad')
        part(['Head',('Nape',.597,.06)],[(72,370,0,60,62,54),(106,371,0,76,80,68),
              (129,371,0,88,88,76),(145,372,0,99,94,88),
              (168,371,5,111,103,96),(184,371,9,105,105,97),
              (199,374,5,77,97,68)],'decaba')
        part('Head',[(5,366,0,11,16,8),(17,366,0,53,55,34),
              (32,364,0,75,77,52),(50,363,0,84,89,67),
              (77,363,0,91,94,80),(98,363,0,90,96,78),
              (111,363,0,81,89,73),(119,363,0,69,84,55)],'941121')
        part('Tassel',[(19,357,43,17,24,13),(37,332,65,34,38,28),
              (74,312,82,34,38,28),(111,302,82,22,29,18),
              (154,286,89,9,13,7)],'81071b')
        part('Tassel',[(v,273,110,r,r,r*.84) for v,r in [
             (147,5),(152,19),(162,28),(176,32),(189,26),(198,17),(201,6)]],'e8d7c0')

    def pose(self,beat):
        return [0,0,0],{'Head':angles(0,.45*sin(beat*pi/8),0).as_quat()}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('role',choices=['winter','santa','dancer'])
    parser.add_argument('photo',type=Path)
    args=parser.parse_args()
    actor=Winter(True) if args.role=='winter' else Stage(args.role=='santa')
    actor.photo=args.photo
    actor.build()
    binary=rig.export(args.role,actor)
    folder=ROOT/'research'/'animation'/'performers'
    folder.mkdir(exist_ok=True,parents=True)
    (folder/(args.role+'.glb')).write_bytes(binary)
    print(args.role,len(rig.bones),'bones',len(binary),'bytes')
