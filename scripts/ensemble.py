"""Generate the two optional ensemble scenes from the shared bind skeleton."""
import json
from math import pi, sin, cos
from zipfile import ZipFile, ZIP_DEFLATED
from scipy.spatial.transform import Rotation
import wanderer as rig
from wanderer import loft, band, ROOT


def oval(col, joint, x, y, z, w, h, d, n=10):
    loft(col,joint,[(y+h*cos(a*pi/6),x,z,w*sin(a*pi/6),d*sin(a*pi/6))
                    for a in (.12,1,2,3,4,5,5.88)],n)


def portrait(style, v, hair, face, trim, jacket, trunk):
    lead=style=='solo'
    fan=style=='fan'
    cut=0 if lead else (v+3 if style=='coat' else v)%8
    dark='26171c' if lead else '171717'
    shade='b8584a' if lead else '705047' if fan else '656565'
    width=[1,.91,1.08,.96,1.04,.92,1.05,1][cut]
    # Cheek, jaw and chin have independent sections for a readable profile.
    loft(face,'Head',[(y,0,z,x*width,d) for y,z,x,d in [
        (1.807,0,.043,.055),(1.78,.006,.085,.102),(1.732,.014,.097,.116),
        (1.699,.015,.095,.109),(1.677,.019,.097,.11),(1.648,.024,.089,.102),
        (1.621,.039,.07,.087),(1.601,.068,.044,.052),(1.596,.083,.029,.027)]],20)
    loft(face,'Head',[(1.713,0,.12,.007,.008),(1.672,0,.133,.011,.016),
                      (1.663,0,.128,.016,.013),(1.659,0,.123,.009,.009)],10)
    oval(shade,'Head',0,1.641,.125,.026,.004,.004)
    oval(face,'Head',0,1.635,.124,.021,.004,.005)
    for s in [-1,1]:
        x=s*.042*width
        oval('f5f2eb','Head',x,1.693,.114,.018,.009,.009)
        oval(dark,'Head',x,1.693,.122,.007,.009,.004)
        oval('ffffff','Head',x-.002,1.697,.126,.002,.002,.001,6)
        oval(dark,'Head',x,1.711,.117,.023,.004,.006)
        oval(face,'Head',s*.094*width,1.674,.007,.015,.027,.018)
        oval(shade,'Head',s*.106*width,1.675,.007,.004,.014,.008,7)
    loft(hair,'Head',[(y,0,z,x*width,d) for y,z,x,d in [
        (1.844,-.02,.026,.037),(1.833,-.019,.066,.083),(1.801,-.01,.104,.12),
        (1.751,-.003,.113,.139),(1.728,.002,.111,.132),
        (1.701,-.032,.107,.093),(1.63,-.059,.086,.066),(1.604,-.072,.062,.039)]],16)
    if cut==0:
        loft(trim,'Head',[(1.859,0,-.015,.03,.038),(1.842,0,-.01,.079,.096),
                          (1.802,0,0,.112,.131),(1.752,0,-.001,.124,.154)],16)
        oval(trim,'Head',0,1.751,.119,.103,.009,.088,14)
        oval(jacket,'Head',0,1.796,.128,.022,.023,.008)
    if cut in (1,4,6):
        # Layered locks bend towards the back, clear of the neck and collar.
        loft(hair,'Head',[(1.735,0,-.064,.118,.084),
                         (1.609,0,-.104,.123,.055),
                         ([1.53,1.62,1.425][(1,4,6).index(cut)],0,-.132,.108,.041)],14)
        for i in range(-4,5):
            x=i*.024
            y=1.49+.04*cos(i*1.7) if cut==1 else 1.589+.009*i if cut==4 else 1.38+.027*cos(i)
            loft(hair,'Head',[(1.797,x*.58,-.051,.035,.056),
                (1.705,x,-.079+.044*(i/4)**2,.038,.066),
                (1.624,x*1.09,-.107+.055*(i/4)**2,.034,.046),
                (y,x*1.13,-.15+.06*(i/4)**2,.016,.023)],8)
    if cut in (2,5):
        oval(hair,'Head',0,1.806,-.12,.075,.072,.078)
        if cut==5:
            for s in (-1,1):
                oval(hair,'Head',s*.113,1.725,-.087,.057,.065,.059)
        else:
            band(trim,'Head',0,1.776,-.122,.073,.069,.015,12)
    if cut==3:
        oval(trim,'Head',0,1.78,-.013,.128,.105,.159,16)
        band(trim,'Head',0,1.738,-.009,.13,.154,.051,16)
        oval(jacket,'Head',0,1.886,-.024,.039,.038,.039)
    if cut==7:
        for i in range(12):
            q=i*pi/6
            oval(hair,'Head',.091*cos(q),1.771+.018*sin(3*q),.101*sin(q),.059,.073,.058,8)
    if cut in (0,6,7) or lead:
        for s in [-1,1]:
            oval(dark,'Head',s*.112,1.68,.003,.028,.057,.049)
            oval(trim,'Head',s*.137,1.68,.003,.012,.043,.036)
            loft(dark,'Head',[(1.862,0,-.012,.013,.017),(1.841,s*.082,-.01,.013,.017),
                (1.781,s*.125,0,.012,.016),(1.696,s*.122,0,.011,.015)],8)
    if lead or (not fan and v in (2,4)):
        # Back panel, pocket and shoulder straps.
        oval(jacket,'Chest',0,1.297,-.154,.164,.227,.099,14)
        band(trim,'Chest',0,1.22,-.212,.134,.06,.131,12)
        for s in (-1,1):
            loft(trim,trunk,[(1.524,s*.124,0,.023,.082),(1.478,s*.139,.09,.023,.026),
                 (1.35,s*.141,.103,.02,.014),(1.205,s*.143,.061,.017,.019),
                 (1.12,s*.152,-.05,.016,.023)],8)
    loft(trim,trunk,[(y,0,z,.005,.005) for y,z in [
        (1.524,.111),(1.47,.125),(1.34,.131),(1.16,.11),(1.05,.128),(.95,.132)]],6)


def costume(style):
    for table in (rig.bones, rig.origins, rig.nodes, rig.surfaces):
        table.clear()
    rig.build()
    rig.surfaces.clear()
    collection={}
    for v in range({'solo':1,'fan':8}.get(style,6)):
        outfit(style,v)
        collection.update({(v,c):data for c,data in rig.surfaces.items()})
    rig.surfaces.clear()
    rig.surfaces.update(collection)


def outfit(style,v):
    lead = style == 'solo'
    long = style == 'coat'
    if lead:
        colors=('291c27','ffcc99','d53a23','ffad21','232844')
    elif style=='fan':
        colors=(['423d40','dcb88a','382529','8d6147','bc8666','39374a','744732','24252a'][v],
                ['ffddc4','d89871','fac6ad','b77e61'][v%4],
                ['62acbb','b2a4b5','7988ad','bc796a','afd8ce','69828f','ac7960','80849d'][v],
                ['afe3e7','5b596d','f7ceaa','d5b8c6'][v%4],'323345')
    else:
        def grey(value):
            return f'{value:02x}'*3
        colors=tuple(map(grey,([36,96,51,29,139,66][v],[198,165,220,135,212,178][v],
                               [92,149,66,125,80,174][v]+(-19 if long else 12),
                               [178,67,145,56,170,72][v],47+9*v)))
    hair,face,jacket,trim,pants=colors
    rig.surfaces.clear()
    # Assemble each wardrobe separately, then merge by variant and material.
    trunk = ['Chest', ('Spine',1.29,.115), ('Pelvis',1.07,.08)]
    torso=[(y,0,0,x,z) for y,x,z in [
        (1.552,.1,.083),(1.538,.18,.106),(1.509,.222,.117),(1.46,.235,.125),(1.34,.195,.129),
        (1.16,.157,.108),(1.05,.175,.126),(.94,.19,.13),
        (.815 if long else .923,.21 if long else .18,.15 if long else .122)]]
    if style=='fan' and v in (0,2,3,5,7):
        # Shared rings prevent flicker from overlapping trim on a bent spine.
        rings=[(h,0,0,.195+.211*(h-1.34),.129+.117*(h-1.34))
               for h in (1.336,1.317,1.3,1.281)]
        loft(jacket,trunk,torso[:5]+rings[:1],12)
        for i in range(3):
            loft(jacket if i==1 else trim,trunk,rings[i:i+2],12)
        loft(jacket,trunk,rings[-1:]+torso[5:],12)
    else:
        loft(jacket,trunk,torso,12)
    band(face,'Neck',0,1.58,0,.063,.065,.18,10)
    band(trim,'Chest',0,1.54,-.018,.132,.128,.086,12)
    portrait(style,v,hair,face,trim,jacket,trunk)
    for s,side in [(-1,'R'),(1,'L')]:
        arm=[side+'Clavicle',(side+'Arm',1.56,.052),(side+'Forearm',1.165,.076),
             (side+'Hand',.91,.025)]
        loft(jacket,arm,[(y,s*x,z,r,r*1.13) for y,x,z,r in [
            (1.557,.206,0,.019),(1.544,.209,0,.046),(1.518,.211,0,.069),
            (1.48,.215,0,.081),(1.442,.22,0,.08),
            (1.31,.246,-.01,.063),(1.204,.258,-.021,.056),(1.165,.26,-.021,.054),
            (1.13,.262,-.018,.055),(1.05,.266,-.009,.054),(.917,.273,.009,.039)]],10)
        band(trim,arm,s*.273,.93,.008,.043,.046,.041,10)
        band(face,side+'Hand',s*.273,.861,.013,.024,.047,.113,8)
        for i in range(5):
            length=[.077,.085,.079,.065,.068][i]
            for k,f in enumerate([.45,.32,.23]):
                bone=side+'Digit'+str(i)+'_'+str(k)
                x,y,z=rig.origins[bone]
                band(face,bone,x,y-length*f/2,z,.01,.01,length*f+.004,5)
        if style == 'fan':
            continue
        leg=['Pelvis',(side+'Thigh',.94,.074),(side+'Shin',.51,.08),(side+'Boot',.1,.04)]
        loft(pants,leg,[(y,s*x,z,r,r*1.13) for y,x,z,r in [
            (.974,.09,0,.087),(.86,.094,0,.093),(.72,.101,.01,.082),
            (.55,.108,.019,.062),(.51,.108,.02,.058),(.46,.109,.016,.061),
            (.385,.11,0,.065),(.16,.111,0,.048),(.09,.111,0,.043)]],10)
        loft(hair,side+'Boot',[(y,s*.111,z,x,d) for y,z,x,d in [
            (.137,-.013,.049,.064),(.097,-.006,.059,.085),
            (.072,.033,.062,.124),(.055,.048,.064,.137),(.022,.048,.064,.138)]],12)
        band(trim,side+'Boot',s*.111,.016,.048,.065,.14,.032,12)


class Motion:
    def __init__(self,style):
        self.stride={'solo':.47,'coat':.395,'commuter':.45}.get(style)
        self.rate=16/(1.16 if self.stride else 6.4)
        self.samples=96 if self.stride else 192

    def pose(self,beat):
        p=beat*pi/8
        if self.stride:
            return rig.pose(p,True,'walker',self.stride)
        root,r=rig.pose(p,False,'walker')
        def turn(name,x,y,z):
            r[name]=Rotation.from_euler('xyz',[x,y,z]).as_quat()
        turn('Chest',.06*cos(8*p),.21*sin(2*p),.095*sin(3*p))
        turn('Head',.093*cos(8*p-.4),-.19*sin(2*p+.4),-.055*sin(3*p))
        for s,side in [(-1,'R'),(1,'L')]:
            q=p+s*.86
            up=.5+.5*sin((2 if s<0 else 3)*q)
            turn(side+'Clavicle',0,.09*s,.26*s*up)
            turn(side+'Arm',-.44-.22*cos(4*q),0,s*(.34+1.98*up))
            turn(side+'Forearm',-.84+.45*up,0,s*(.65+.26*sin(8*q)))
            turn(side+'Hand',.23*sin(8*q-.3),s*.38,.17*sin(6*q))
            for i in range(5):
                for k in range(3):
                    curl=(.31+.25*sin(4*q-.14*i-.17*k))*(.72 if k==0 else 1)
                    turn(side+'Digit'+str(i)+'_'+str(k),.39 if i==4 else 0,0,-s*curl)
        return root,r


if __name__=='__main__':
    for name,styles in [('03-walk',['solo','commuter','coat']),('08-avatar',['fan'])]:
        with ZipFile(ROOT/'Визуализации'/(name+'.mvpreset')) as source:
            m=json.loads(source.read('manifest.json'))
        m['id']+='-3d'
        m['name']+=' 3D'
        m['assets']=[s+'.glb' for s in styles]
        with ZipFile(ROOT/'experimental'/(m['id']+'.mvpreset'),'w',ZIP_DEFLATED) as out:
            out.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
            for style in styles:
                costume(style)
                out.writestr(style+'.glb',rig.export(style,Motion(style)))
