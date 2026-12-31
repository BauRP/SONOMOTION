"""Build three offline DJ rigs. Coordinates in metres, positive Z toward camera."""
import argparse
import json
from math import cos, sin, pi
from pathlib import Path
import zipfile
import numpy as np
from scipy.spatial.transform import Rotation as R
import wanderer as rig
from wanderer import band, bone, loft, origins, surfaces
from performers import Performer
from ensemble import oval
from silk import angles, points


def unit(v):
    return v/np.linalg.norm(v)


def swing(a,b):
    a,b=unit(a),unit(b)
    return R.from_quat([*np.cross(a,b),1+np.dot(a,b)])


def ease(t):
    t=max(0,min(1,t))
    return t*t*t*(10+t*(6*t-15))


class DJ(Performer):
    def __init__(self,concert,hexagon=False):
        super().__init__(False)
        self.concert=concert
        self.source='live-dj' if concert else 'chrome-dj-art'
        self.skin='995f49' if concert else '1c1924'
        self.glove=self.skin if concert else '493d50'
        self.hexagon=hexagon
        if hexagon:
            self.source='neon-hex-dj'
            self.skin=self.glove='ae6643'
        self.samples=384
        self.rate=16/12

    def hand_mesh(self,s,p):
        # One continuously weighted surface per finger. The palm flares from
        # the wrist into the knuckles, with a separate opposable thumb base.
        hand=p+'Hand'
        chain=[p+'Forearm',(hand,.911,.028)]
        loft(self.glove,chain,[(y,s*x,z,r,d) for y,x,z,r,d in [
            (.939,.273,.007,.027,.032),(.91,.273,.009,.025,.031),
            (.891,.272,.014,.024,.038),(.862,.27,.013,.024,.046),
            (.835,.272,.013,.021,.047),(.814,.274,.013,.016,.043),
            (.807,.274,.013,.011,.034)]],18)
        for j,length in enumerate([.077,.085,.079,.065,.068]):
            base=p+'Digit'+str(j)+'_'
            x,y,z=origins[base+'0']
            finger=[hand,(base+'0',y,.012),(base+'1',y-.45*length,.011),
                    (base+'2',y-.77*length,.008)]
            radius=[.0101,.0103,.0097,.0087,.013][j]
            loft(self.glove,finger,[(y-t*length,x+s*dx,z,radius*r,radius*r*.94)
                for t,r,dx in [(-.24,1.12,.009 if j==4 else 0),(0,1.08,0),
                    (.29,.93,0),(.44,1,0),(.55,.91,0),(.77,.86,0),
                    (.9,.8,0),(.97,.59,0),(1,.23,0)]],10)
            if j<4 and not self.concert and not self.hexagon:
                # Short reflective seam on the back of the leather glove.
                band('716176',base+'0',x+s*.009,y-.013,z,.0016,.004,.019,8)
        if not self.concert and not self.hexagon:
            for j in range(3):
                band('64586a',hand,s*.293,.85,.033-.02*j,.003,.003,.042,8)

    def details(self):
        # Fill the former flat rear material with dimensional hair, ears and
        # clothing. Keep the original face projection clear in front.
        dark='141421'
        if self.concert:
            for i in range(34):
                a=2*pi*i/34
                x=.088*cos(a)
                z=-.034+.081*sin(a)
                y=1.785+.024*sin(a)+.009*sin(7*a)
                oval(['20171c','291d20','17151b'][i%3],'Head',x,y,z,.028,.038,.033,8)
            oval('21171b','Head',0,1.796,-.014,.099,.057,.105,16)
            for s in [-1,1]:
                oval('714332','Head',s*.096,1.69,.006,.015,.031,.022)
                oval('452a27','Head',s*.107,1.69,.006,.006,.017,.01)
                band('17171c','Head',s*.092,1.714,.031,.006,.043,.009)
            band(dark,'Neck',0,1.538,-.028,.117,.087,.038,24)
        elif self.hexagon:
            # The rear curls lag the head, with a shorter lag near the roots.
            for i in range(17):
                a=pi*i/16
                x=.122*cos(a)
                z=-.041-.092*sin(a)
                y=1.764+.041*cos(3*a)
                oval(['46202b','542527','37171e'][i%3],'Hair',x,y,z,.042,.061,.043,9)
        else:
            for s in [-1,1]:
                oval(dark,'Head',s*.113,1.703,.004,.029,.064,.058,14)
                oval('396187' if s<0 else 'ae4160','Head',s*.139,1.703,.004,.009,.05,.045,14)
                oval(dark,'Head',s*.145,1.703,.004,.007,.042,.038,14)
                loft(dark,'Head',[(1.823,0,-.01,.012,.02),(1.804,s*.074,-.01,.012,.02),
                     (1.764,s*.116,0,.012,.019),(1.715,s*.121,0,.012,.016)],12)
            for i in range(-7,8):
                x=.014*i
                loft(['241823','361c2b','271c2f'][i%3],['Head',('Hair',1.718,.077)],[
                    (1.804,x*.54,-.043,.019,.036),(1.73,x,-.097+.056*(i/7)**2,.024,.044),
                    (1.623,x*1.06,-.091+.049*(i/7)**2,.024,.043),
                    (1.571+.012*cos(i*2),x*1.04,-.099+.044*(i/7)**2,.015,.03)],10)
            band('211e29','Neck',0,1.558,0,.077,.082,.061,24)
        # Back seams follow the individual garment contours.
        trunk=['Chest',('Spine',1.29,.115),('Pelvis',1.07,.08)]
        for s in (-1,1):
            line='2b646d' if self.concert else '6b3835' if self.hexagon else '484154'
            loft(line,trunk,[(y,s*x,z,.003,.004) for y,x,z in [
                (1.507,.113,-.09),(1.409,.134,-.104),(1.334,.119,-.105),
                (1.226,.097,-.097),(1.09,.102,-.094)]],8)

    def build(self):
        rig.build()
        surfaces.clear()
        trunk=['Chest',('Spine',1.29,.115),('Pelvis',1.07,.08)]
        def body(chain,rows,col):
            self.wrap(self.source,chain,[(y,0,z,r,d,v,c,w) for y,r,d,z,v,c,w in rows],col,48)
        if self.hexagon:
            body(trunk,[(1.56,.084,.074,0,27,719,65),(1.535,.163,.096,0,50,719,160),
              (1.493,.204,.118,0,87,719,202),(1.41,.194,.144,.008,156,719,191),
              (1.34,.177,.145,.01,224,719,172),(1.232,.151,.118,0,321,719,145),
              (1.075,.178,.12,0,430,719,175),(.955,.184,.121,0,450,719,171)],'24121e')
            body('Head',[(1.875,.032,.04,0,33,217,55),(1.84,.12,.12,0,64,225,128),
              (1.798,.142,.146,0,102,244,142),(1.756,.141,.148,0,134,258,140),
              (1.723,.135,.143,.01,163,269,138),(1.697,.126,.14,.018,187,277,136),
              (1.664,.114,.128,.027,220,282,131),(1.624,.092,.101,.04,262,296,117),
              (1.603,.063,.072,.056,293,313,83)],'37121c')
            # The curls are attached to the cranium, clear of the cheek.
            for k in range(23):
                a=k*2*pi/23
                y=1.73+.047*cos(3*a)
                r=.038+.012*cos(5*a)
                x=.115*cos(a)
                z=-.084+.062*sin(a)
                oval(['351622','542124','6a2823'][k%3],'Head',x,y,z,r,1.18*r,r,10)
            for side in [-1,1]:
                band('d29443','Head',side*.115,1.635,.048,.009,.014,.067,16)
        elif self.concert:
            body(trunk,[(1.56,.084,.069,0,245,177,59),(1.53,.15,.093,0,261,177,99),
              (1.49,.209,.122,0,285,177,120),(1.41,.213,.143,0,361,177,128),
              (1.33,.191,.132,0,430,177,124),(1.19,.153,.119,0,560,177,109),
              (1.075,.16,.117,0,694,177,109)],'171623')
            body('Head',[(1.838,.009,.018,0,5,178,14),(1.825,.071,.088,0,21,178,58),
              (1.784,.105,.119,0,49,178,78),(1.729,.102,.124,.009,91,178,79),
              (1.688,.097,.122,.012,131,178,76),(1.632,.082,.104,.022,175,178,65),
              (1.598,.055,.074,.048,201,178,46),(1.59,.026,.039,.061,210,178,27)],'21191c')
        else:
            body(trunk,[(1.567,.071,.076,0,17,720,60),(1.54,.094,.084,0,39,720,77),
              (1.52,.178,.101,0,67,720,166),(1.475,.205,.113,0,93,720,188),
              (1.392,.183,.144,.015,165,720,176),(1.344,.177,.146,.016,208,720,166),
              (1.26,.145,.107,0,277,720,141),(1.19,.139,.103,0,326,720,138),
              (1.075,.176,.123,0,432,720,188)],'211e29')
            body('Head',[(1.817,.015,.019,0,9,260,32),(1.808,.068,.079,0,20,260,104),
              (1.777,.1,.11,0,56,260,155),(1.734,.108,.122,0,126,260,165),
              (1.699,.106,.12,.014,186,260,158),(1.675,.097,.111,.019,229,260,145),
              (1.639,.089,.101,.022,277,260,136),(1.603,.071,.083,.031,327,260,113),
              (1.588,.038,.049,.055,344,260,68)],'241727')
        if not self.concert:
            bone('Hair','Head',0,1.735,-.06)
        self.details()
        band('8e5340' if self.concert or self.hexagon else 'c4876a','Neck',0,1.56,.005,.061,.069,.157,28)
        for s,p in [(-1,'R'),(1,'L')]:
            self.arm(s,p,covered=not self.concert,custom_hand=True)
            self.hand_mesh(s,p)
            for key in ['792b8d','f2acef']:
                surfaces.pop(key,None)
            if not self.concert:
                chain=[p+'Arm',(p+'Forearm',1.165,.074),(p+'Hand',.912,.024)]
                # The leather sleeve owns the upper arm surface, including the cap.
                cap=[(1.545,.173,.03,500),(1.518,.179,.065,524)] if self.hexagon else [
                    (1.535,.173,.017,500),(1.518,.179,.058,524)]
                rows=cap+[(1.483,.186,.073,570),
                      (1.421,.196,.071,642),(1.31,.23,.063,751),(1.21,.25,.051,856),
                      (1.166,.26,.049,903),(1.131,.263,.055,873),(1.07,.265,.054,770),
                      (.988,.272,.043,657),(.933,.273,.035,529)]
                self.wrap(self.source,chain,[(y,s*x,-.02 if 1.04<y<1.25 else .005,
                          r,r*1.1,v,237 if self.hexagon or y>1.16 else 712,116 if self.hexagon else 96) for y,x,r,v in rows],'221f29')
            band('22202b',p+'Forearm',s*.273,.942,.007,.042,.042,.038)
            band('51c7ee' if s<0 else 'df9271',p+'Forearm',s*.273,.949,.007,.043,.043,.006)
            bone(p+'Tip',p+'Digit0_2',s*.274,.740,.044)

    def pose(self,beat):
        t=beat*.75
        # Offset the concert entrance, point at the audience and pump a fist.
        if self.concert:
            t=(t+1.125)%12
        a=2*pi*t/12
        root=np.array([.046*sin(2*a),.955+.007*cos(16*a),0])
        spine=angles(-.074,.091*sin(2*a),-.041*sin(2*a))
        chest=angles(-.052,.061*sin(2*a),.035*sin(4*a))
        rot={'Spine':spine,'Chest':chest,'Neck':angles(.032,0,.03*cos(4*a)),
             'Head':angles(.08+.083*sin(16*a),.26*sin(2*a-.6),.061*cos(3*a))}
        if not self.concert:
            rot['Hair']=angles(.048*sin(16*a-.81),-.093*cos(2*a-.86),.053*sin(4*a-.52))
        def offset(n,parent):
            return origins[n]-origins[parent]
        upper=spine*chest
        base=root+offset('Spine','Pelvis')+spine.apply(offset('Chest','Spine'))
        for s,p in [(-1,'R'),(1,'L')]:
            u=(t+(6 if s>0 else 0))%12
            up=ease((u-1.4)/1.4)*(1-ease((u-4)/1.5))
            if self.hexagon:
                # Both hands stay near the desk, with alternating reaches.
                up=0
            salute=up*ease((u-2.7)/.45)*(1-ease((u-3.7)/.4)) if self.concert else 0
            lift=up*(.89+.055*sin(16*a))
            clav=angles(0,-s*.08,s*(.041+.34*lift))
            rot[p+'Clavicle']=clav
            shoulder=base+upper.apply(offset(p+'Clavicle','Chest')+clav.apply(offset(p+'Arm',p+'Clavicle')))
            # Target the index tip in deck space. Move the wrist to compensate
            # for the changing finger curl, including at either end of the loop.
            tap=(.5+.5*cos(16*a+(pi if self.hexagon and s>0 else 0)))**3
            hand=angles(0,s*1.42,0)
            aim=unit(np.array([-s*.37+s*.53*up,-.72+1.66*up,.82-.57*up]))
            hand=R.from_rotvec(aim*s*1.34*up)*swing([0,-1,0],aim)*hand
            for j in range(5):
                for k in range(3):
                    curl=(.14+.09*j+.024*sin(8*a+j))*(1-up)+(.075+.067*sin(8*a+j*.43))*up
                    if j==0:curl=.065+.14*(1-tap)*(1-up)
                    if self.concert:
                        curl+=salute*(.51 if j==4 else .95 if j!=0 or s<0 else 0)
                    rot[f'{p}Digit{j}_{k}']=angles((.34 if j==4 else (1.5-j)*.165*up) if k==0 else 0,0,-s*curl)
            tip=hand.apply(offset(p+'Digit0_0',p+'Hand'))
            local=hand
            for k in range(3):
                name=p+'Digit0_'+str(k)
                local=local*rot[name]
                tip+=local.apply(offset(p+'Tip' if k==2 else p+'Digit0_'+str(k+1),name))
            finger=np.array([s*(.181+.066*sin(4*a)+.047*cos(2*a)),1.042+.019*(1-tap),.48])
            if self.hexagon:
                finger[0]=s*(.185+.055*sin(4*a+s)+.037*cos(2*a))
                finger[1]+=.046*(1-tap)*(.5+.5*s*sin(2*a))
            wrist=(finger-tip)*(1-up)+up*np.array([s*(.504+.064*sin(4*a)-.085*salute),1.85+.048*cos(8*a)-.099*salute,.17])
            # Analytic two-link IK. The pole stays outside the rib cage.
            v=offset(p+'Forearm',p+'Arm')
            w=offset(p+'Hand',p+'Forearm')
            b,c=np.linalg.norm(v),np.linalg.norm(w)
            axis=unit(wrist-shoulder)
            d=min(b+c-.009,np.linalg.norm(wrist-shoulder))
            pole=np.array([s*.58,-.68,-.94])
            across=unit(pole-axis*np.dot(pole,axis))
            h=(b*b-c*c+d*d)/(2*d)
            elbow=axis*h+across*np.sqrt(max(0,b*b-h*h))
            arm=swing(v,elbow)
            fore=swing(arm.apply(w),axis*d-elbow)*arm
            rot[p+'Arm']=(upper*clav).inv()*arm
            rot[p+'Forearm']=arm.inv()*fore
            rot[p+'Hand']=fore.inv()*hand
        return root.tolist(),{n:r.as_quat() for n,r in rot.items()}

    def anchors(self,poses):
        return {'controls':[[round(float(x),6) for n in ['RTip','LTip'] for x in pts[n][:2]]
                            for pts in (points(root,q) for root,q in poses)]}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('style',choices=['mixer','concert','hexdesk'])
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    performer=DJ(args.style=='concert',args.style=='hexdesk')
    performer.build()
    model=rig.export(args.style,performer)
    asset=args.style+'.glb'
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/asset).write_bytes(model)
    with zipfile.ZipFile(args.source) as src:
        manifest=json.loads(src.read('manifest.json'))
        assert manifest['id']==('33-neon-hex' if performer.hexagon else '37-cyan-crowd' if performer.concert else '23-chrome-dj')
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
