"""Generate the two optional ensemble scenes from the shared bind skeleton."""
import json
from math import pi, sin, cos
from zipfile import ZipFile, ZIP_DEFLATED
from scipy.spatial.transform import Rotation
import wanderer as rig
from wanderer import loft, band, ROOT


def costume(style):
    for table in (rig.bones, rig.origins, rig.nodes, rig.surfaces):
        table.clear()
    rig.build()
    rig.surfaces.clear()
    lead = style == 'solo'
    long = style in ('coat','fan')
    hair,face,jacket,trim,pants = (
        ('291c27','ffcc99','d53a23','ffad21','232844') if lead else
        ('292929','bcbcbc','545454','999999','373737') if long else
        ('484848','dddddd','999999','393939','242424'))
    if style == 'fan':
        hair,face,jacket,trim = '484450','ffddc4','889aaa','b3dada'
    trunk = ['Chest', ('Spine',1.29,.115), ('Pelvis',1.07,.08)]
    loft(jacket,trunk,[(y,0,0,x,z) for y,x,z in [
        (1.55,.095,.08),(1.52,.19,.107),(1.47,.221,.123),(1.34,.195,.129),
        (1.16,.157,.108),(1.05,.175,.126),(.94,.19,.13),
        (.815 if long else .923,.21 if long else .18,.15 if long else .122)]],12)
    band(face,'Neck',0,1.58,0,.063,.065,.18,10)
    band(trim,'Chest',0,1.54,-.018,.132,.128,.086,12)
    if not long:
        loft(trim,'Head',[(1.866,0,-.024,.026,.029),(1.849,0,-.02,.069,.084),
                           (1.798,0,.005,.111,.125),(1.753,0,.008,.119,.144)],14)
        band(trim,'Head',0,1.751,.118,.096,.085,.014,12)
    if lead:
        band(jacket,'Chest',0,1.45,-.121,.139,.088,.14,12)
        band(trim,'Chest',0,1.442,-.125,.14,.089,.024,12)
    loft(face,'Head',[(y,0,z,x,d) for y,z,x,d in [
        (1.806,0,.054,.07),(1.77,.01,.096,.104),(1.68,.02,.098,.113),
        (1.625,.038,.079,.083),(1.594,.073,.043,.034)]],14)
    loft(hair,'Head',[(y,0,z,x,d) for y,z,x,d in [
        (1.851,-.018,.033,.045),(1.83,-.015,.08,.094),(1.78,.003,.112,.132),
        (1.734,.006,.114,.139),(1.69,-.044,.102,.079),
        (1.526 if long else 1.619,-.064,.11 if long else .073,.061)]],14)
    loft(face,'Head',[(1.703,0,.123,.009,.009),(1.661,0,.133,.014,.018),
                      (1.653,0,.121,.01,.009)],8)
    if style == 'fan':
        band(hair,'Head',0,1.804,-.12,.074,.07,.127,10)
    for s,side in [(-1,'R'),(1,'L')]:
        band(hair,'Head',s*.052,1.691,.117,.017,.009,.018,8)
        band(face,'Head',s*.096,1.678,0,.014,.021,.049,8)
        if lead:
            for i in range(3):
                loft(hair,'Head',[(1.795,s*.069,.045,.04,.061),
                    (1.747,s*(.064+i*.019),.097-i*.021,.026,.038),
                    (1.69-i*.018,s*(.066+i*.018),.119-i*.035,.002,.002)],7)
        arm=[side+'Clavicle',(side+'Arm',1.502,.052),(side+'Forearm',1.165,.076),
             (side+'Hand',.91,.025)]
        loft(jacket,arm,[(y,s*x,z,r,r*1.13) for y,x,z,r in [
            (1.528,.182,0,.038),(1.495,.205,0,.073),(1.442,.223,0,.079),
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
