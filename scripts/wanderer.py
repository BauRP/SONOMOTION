"""Build the original #63 test costume and skeleton. Requires numpy and scipy."""
import argparse
import json
import struct
import zipfile
from collections import defaultdict
from math import sin, cos, pi, atan2, acos, hypot
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[1]
bones, origins, nodes = {}, {}, []
surfaces = defaultdict(lambda: ([], [], [], [], []))
ink, shell, trim, steel, glass = '111222', '30304c', '464562', '9499b9', '151733'
pink, blue, purple, ice = 'ff47dc', '27edff', 'a471ff', 'defcff'


def bone(name, parent, x, y, z=0):
    i = bones[name] = len(nodes)
    pos = origins[name] = np.array([x, y, z], float)
    if parent:
        nodes[bones[parent]].setdefault('children', []).append(i)
        pos = pos - origins[parent]
    nodes.append(dict(name=name, translation=pos.tolist()))


def skin(chain, y):
    if isinstance(chain, str):
        return [bones[chain], 0, 0, 0], [1, 0, 0, 0]
    a = chain[0]
    for b, height, half in chain[1:]:
        if y > height-half:
            f = max(0, min(1, (height+half-y)/(2*half)))
            f = f*f*(3-2*f)
            return [bones[a], bones[b], 0, 0], [1-f, f, 0, 0]
        a = b
    return skin(a, y)


def loft(color, chain, rows, n=16):
    """Horizontal elliptical cross sections from crown to sole, in metres."""
    pos, normals, joints, weights, indices = surfaces[color]
    start = len(pos)
    for i, (y, x, z, rx, rz) in enumerate(rows):
        j, w = skin(chain, y)
        top, bottom = rows[max(0, i-1)], rows[min(i+1, len(rows)-1)]
        for k in range(n):
            a = 2*pi*k/n
            p = lambda r: np.array([r[1]+r[3]*cos(a), r[0], r[2]+r[4]*sin(a)])
            normal = np.cross([-rx*sin(a), 0, rz*cos(a)], p(bottom)-p(top))
            pos.append(p(rows[i]))
            normals.append(normal/max(1e-10, np.linalg.norm(normal)))
            joints.append(j)
            weights.append(w)
            if i:
                u, v = start+(i-1)*n+k, start+(i-1)*n+(k+1)%n
                indices.extend([u, v, u+n, u+n, v, v+n])
    end = start+(len(rows)-1)*n
    for k in range(1, n-1):
        indices.extend([start, start+k+1, start+k, end, end+k, end+k+1])


def band(color, chain, x, y, z, rx, rz, h, n=16):
    loft(color, chain, [(y+h*f, x, z, rx*r, rz*r) for f,r in
                           [(.5,.89),(.36,1),(-.36,1),(-.5,.89)]], n)


def build():
    bone('Pelvis', None, 0, .955)
    bone('Spine', 'Pelvis', 0, 1.08)
    bone('Chest', 'Spine', 0, 1.3)
    bone('Neck', 'Chest', 0, 1.53)
    bone('Head', 'Neck', 0, 1.61, .017)
    trunk = ['Chest', ('Spine',1.29,.115), ('Pelvis',1.07,.08)]
    loft(shell, trunk, [(y,0,0,x,z) for y,x,z in [
        (1.56,.085,.088),(1.535,.167,.11),(1.49,.231,.13),(1.435,.234,.147),
        (1.36,.215,.145),(1.24,.184,.128),(1.17,.176,.123),(1.13,.181,.133),
        (1.105,.172,.126),(1.04,.197,.135),(1.005,.195,.136),(.98,.182,.127)]], 32)
    band(ink,trunk,0,.974,0,.186,.133,.067,32)
    band(purple,trunk,0,.954,0,.185,.133,.009,32)
    band(ink,'Pelvis',0,.935,0,.175,.118,.16,24)
    band(ink,'Neck',0,1.58,0,.077,.074,.2)
    band(trim,'Chest',0,1.56,-.025,.153,.14,.106,24)
    band(ink,'Chest',0,1.614,-.025,.145,.132,.019,24)
    band(purple,'Chest',0,1.601,-.025,.152,.139,.006,24)
    # Enclosed hood, ballistic faceplate and luminous wraparound visor.
    loft(ink,'Head',[(y,0,z,x,d) for y,z,x,d in [
        (1.851,-.023,.035,.05),(1.84,-.02,.082,.097),(1.8,-.014,.116,.128),
        (1.74,-.01,.13,.144),(1.65,-.01,.126,.139),(1.582,-.04,.114,.127),
        (1.543,-.056,.1,.103)]],24)
    loft(glass,'Head',[(y,0,z,x,d) for y,z,x,d in [
        (1.8,.079,.062,.057),(1.767,.078,.103,.077),(1.70,.077,.108,.088),
        (1.65,.084,.09,.065),(1.604,.092,.052,.05),(1.595,.09,.037,.038)]],24)
    for y,h,col in [(1.731,.016,blue),(1.713,.004,ice)]:
        band(col,'Head',0,y,.081,.11,.089,h,32)
    loft(steel,trunk,[(y,0,z,.004,.004) for y,z in
                       [(1.54,.116),(1.432,.148),(1.36,.146),(1.24,.129),(1.17,.124),(1.075,.135),(.98,.13)]],8)
    for s,side,accent in [(-1,'R',pink),(1,'L',blue)]:
        # Side piping and reinforced waist panels.
        loft(accent,trunk,[(y,s*x,z,.005,.006) for y,x,z in [
            (1.31,.186,-.066),(1.21,.15,-.079),(1.165,.125,-.091),
            (1.136,.124,-.1),(1.09,.156,-.066),(1.026,.174,-.067)]],8)
        band(trim,trunk,s*.13,1.017,-.101,.03,.014,.038,8)
        band(ink,'Head',s*.123,1.704,.002,.018,.055,.105)
        band(accent,'Head',s*.14,1.705,.002,.004,.037,.059)
        # Mirrored butterfly light piping. Follow the curvature of the back.
        for path in [[(.01,1.31),(.055,1.414),(.156,1.464),(.126,1.369),(.036,1.305),(.01,1.31)],
                     [(.014,1.301),(.102,1.321),(.089,1.254),(.039,1.208),(.014,1.301)],
                     [(.008,1.315),(.081,1.372),(.156,1.464)]]:
            for (x,y),(xx,yy) in zip(path,path[1:]):
                if y<yy: x,y,xx,yy=xx,yy,x,y
                rows=[]
                for a in np.linspace(0,1,6):
                    u,v=x+(xx-x)*a,y+(yy-y)*a
                    radius=np.interp(v,[1.2,1.36,1.44,1.49],[.126,.145,.147,.13])
                    z=-radius*(1-(u/(.19+.15*(v-1.2)))**2)**.5-.006
                    rows.append((v,s*u,z,.006,.008))
                loft(pink if s<0 else purple,trunk,rows,8)
        clav,arm,fore,hand=[side+k for k in ('Clavicle','Arm','Forearm','Hand')]
        bone(clav,'Chest',s*.063,1.493)
        bone(arm,clav,s*.215,1.478)
        bone(fore,arm,s*.26,1.165,-.021)
        bone(hand,fore,s*.273,.907,.009)
        chain=[clav,(arm,1.49,.07),(fore,1.165,.069),(hand,.91,.033)]
        loft(shell,chain,[(y,s*x,z,r,r*1.12) for y,x,z,r in [
            (1.531,.191,0,.028),(1.51,.211,0,.068),(1.466,.22,0,.086),
            (1.401,.232,0,.083),(1.29,.249,-.01,.069),(1.208,.258,-.018,.067),
            (1.19,.26,-.021,.071),(1.16,.26,-.021,.062),(1.132,.262,-.019,.07),
            (1.08,.264,-.013,.068),(.995,.27,0,.054),(.954,.272,.005,.057),(.915,.273,.008,.045)]])
        for y,r,h,col in [(1.401,.085,.027,ink),(1.388,.084,.009,accent),(1.356,.081,.006,steel),
                          (.931,.054,.057,ink),(.929,.055,.013,accent)]:
            band(col,chain,s*np.interp(y,[.93,1.36,1.401],[.273,.238,.232]),y,.008 if y<1 else 0,r,r*1.12,h)
        band(ink,hand,s*.273,.86,.013,.027,.051,.117)
        for i in range(5):
            x,z=.274 if i<4 else .254,.044-.021*i if i<4 else .056
            y=.817 if i<4 else .869
            parent=hand
            for k in range(3):
                name=side+'Digit'+str(i)+'_'+str(k)
                bone(name,parent,s*x,y,z)
                length=[.077,.085,.079,.065,.068][i]*[.45,.32,.23][k]
                band(trim if k==0 else ink,name,s*x,y-length/2,z,.010,.010,length+.005,8)
                y-=length
                parent=name
        leg,knee,foot=[side+k for k in ('Thigh','Shin','Boot')]
        bone(leg,'Pelvis',s*.102,.94)
        bone(knee,leg,s*.108,.509,.02)
        bone(foot,knee,s*.111,.085)
        pants=['Pelvis',(leg,.935,.063),(knee,.51,.09),(foot,.105,.045)]
        loft(ink,pants,[(y,s*x,z,r,r*1.15) for y,x,z,r in [
            (.99,.091,0,.088),(.875,.094,0,.095),(.764,.1,.004,.092),(.623,.107,.015,.071),
            (.543,.108,.02,.07),(.501,.108,.02,.063),(.465,.109,.018,.071),
            (.385,.11,-.002,.072),(.24,.111,-.005,.054),(.146,.111,0,.052),(.09,.111,0,.045)]])
        band(shell,pants,s*.168,.781,-.003,.042,.08,.122,12)
        band(trim,pants,s*.168,.826,-.003,.044,.083,.032,12)
        band(accent,pants,s*.178,.817,-.003,.037,.084,.007,12)
        band(shell,pants,s*.108,.515,.075,.056,.028,.125)
        band(trim,pants,s*.102,.726,.008,.093,.108,.046)
        band(shell,foot,s*.111,.111,0,.065,.081,.146)
        band(accent,foot,s*.111,.16,0,.066,.08,.011)
        band(steel,foot,s*.111,.113,-.078,.019,.006,.06,8)
        for step in range(3):
            band(steel,foot,s*.111,.108-step*.002,.079+step*.023,.039,.005,.006,8)
        band(trim,foot,s*.111,.058,.058,.071,.144,.095,24)
        band(ink,foot,s*.111,.018,.058,.073,.148,.036,24)
        band(accent,foot,s*.111,.032,.058,.074,.149,.007,24)


def pose(phase, walk):
    # Root offsets and two-link leg solve. Both feet lock in the idle.
    swing = sin(phase)
    sway = (.022 if walk else .035)*swing
    drop = .024+.018*cos(phase*2) if walk else .018+.007*cos(phase*2)
    root = [sway,.955-drop,0]
    angles = {'Spine':[-.05,.12*swing,.55*sway],
              'Chest':[.04+.022*cos(2*phase),.09*swing,1.3*sway],
              'Neck':[.055*cos(phase),-.13*swing,0],
              'Head':[.045*sin(phase*2),(-.11 if walk else .48)*sin(phase-.55),-.03*swing]}
    for s,side in [(-1,'R'),(1,'L')]:
        p = phase + (pi if s<0 else 0)
        z = .23*cos(p) if walk else 0
        lift = .135*max(0,-sin(p))**2 if walk else 0
        dy = .855-drop-lift
        dx = .009*s-sway
        a,b = hypot(.431,.02,.006),hypot(.424,.02,.003)
        d = hypot(dy,dx,z)
        bend = acos(np.clip((d*d-a*a-b*b)/(2*a*b),-1,1))
        pitch = -atan2(z,hypot(dx,dy))-atan2(b*sin(bend),a+b*cos(bend))
        tilt = atan2(dx,dy)
        # Remove the small bind-pose deviations of both bones.
        upper = Rotation.from_euler('ZX',[tilt,pitch])
        lower = upper*Rotation.from_euler('x',bend)
        def bind(v):
            x,y,z=v
            return Rotation.from_euler('ZX',[atan2(x,-y),-atan2(z,hypot(x,y))])
        thigh = upper*bind([s*.006,-.431,.02]).inv()
        shin = lower*bind([s*.003,-.424,-.02]).inv()
        angles[side+'Thigh']=thigh
        angles[side+'Shin']=thigh.inv()*shin
        angles[side+'Boot']=shin.inv()*Rotation.from_euler('x',lift*2.7)
        angles[side+'Clavicle']=[0,.04*sin(p),.026*s*cos(2*p)]
        angles[side+'Arm']=[(.45 if walk else .065)*cos(p)+.105,0,s*(.064+.045*cos(2*p))]
        angles[side+'Forearm']=[-.28-.105*cos(p-.37),s*.04,0]
        angles[side+'Hand']=[.08*sin(p-.35),s*.14,0]
        for i in range(5):
            for k in range(3):
                curl=(.19+.043*i+.09*sin(p-.1*i))*(.65 if k==0 else 1)
                angles[side+'Digit'+str(i)+'_'+str(k)]=[.36 if i==4 else 0,0,-s*curl]
    return root, {name:(r if isinstance(r,Rotation) else Rotation.from_euler('xyz',r)).as_quat()
                  for name,r in angles.items()}


def export():
    doc=dict(asset=dict(version='2.0',generator='SonoMotion Wanderer'),scenes=[dict(nodes=[0,len(nodes)])],
             scene=0,nodes=nodes,accessors=[],bufferViews=[],animations=[],materials=[])
    data=bytearray()

    def put(values, kind, dtype='f', bounds=False):
        arr=np.asarray(values,dtype={'f':'<f4','H':'<u2'}[dtype])
        index=len(doc['accessors'])
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=arr.nbytes))
        data.extend(arr.tobytes())
        data.extend(bytes(-len(data)%4))
        acc=dict(bufferView=index,type=kind,count=len(arr),componentType=5126 if dtype=='f' else 5123)
        if bounds:
            acc.update(min=np.atleast_1d(arr.min(axis=0)).tolist(),max=np.atleast_1d(arr.max(axis=0)).tolist())
        doc['accessors'].append(acc)
        return index

    inverse=[]
    for origin in origins.values():
        m=np.eye(4)
        m[:3,3]=-origin
        inverse.append(m.T)
    doc['skins']=[dict(joints=list(bones.values()),skeleton=0,inverseBindMatrices=put(inverse,'MAT4'))]
    nodes.append(dict(mesh=0,skin=0,name='Wanderer'))
    parts=[]
    for i,(color,(xyz,norm,j,w,idx)) in enumerate(surfaces.items()):
        rgb=[(v/255)**2.2 for v in bytes.fromhex(color)]
        mat=dict(pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],roughnessFactor=.59,metallicFactor=.15))
        if color in (blue,pink,purple,ice):
            mat['emissiveFactor']=rgb
        doc['materials'].append(mat)
        assert np.min(w)>=0 and np.allclose(np.sum(w,axis=1),1)
        assert max(idx)<len(xyz)<=65535
        attrs=dict(POSITION=put(xyz,'VEC3',bounds=True),NORMAL=put(norm,'VEC3'),
                   JOINTS_0=put(j,'VEC4','H'),WEIGHTS_0=put(w,'VEC4'))
        parts.append(dict(attributes=attrs,material=i,indices=put(idx,'SCALAR','H')))
    doc['meshes']=[dict(primitives=parts)]
    for walk,duration,steps in [(False,6,72),(True,129/120,108)]:
        time=put(np.linspace(0,duration,steps+1),'SCALAR',bounds=True)
        poses=[pose(p,walk) for p in np.linspace(0,2*pi,steps+1)]
        samplers,channels=[],[]
        for name in ['Pelvis',*poses[0][1]]:
            root=name=='Pelvis'
            values=[pos if root else q[name] for pos,q in poses]
            path='translation' if root else 'rotation'
            assert np.allclose(values[0],values[-1])
            channels.append(dict(sampler=len(samplers),target=dict(node=bones[name],path=path)))
            samplers.append(dict(input=time,output=put(values,'VEC3' if root else 'VEC4')))
        doc['animations'].append(dict(name='Walk' if walk else 'Look',channels=channels,samplers=samplers))
    doc['buffers']=[dict(byteLength=len(data))]
    raw=json.dumps(doc,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(data),len(raw),b'JSON')+raw+struct.pack('<I4s',len(data),b'BIN\0')+data


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--source',type=Path,help='Original #63 .mvpreset to package alongside the GLB')
    args=parser.parse_args()
    build()
    binary=export()
    args.output.mkdir(exist_ok=True,parents=True)
    (args.output/'wanderer.glb').write_bytes(binary)
    print(len(bones),'bones',sum(len(v[0]) for v in surfaces.values()),'vertices')
    if args.source:
        with zipfile.ZipFile(args.source) as src:
            m=json.loads(src.read('manifest.json'))
            assert m['id']=='63-neon-wanderer' and m['scene']=='neonWanderer'
            m.update(id='63-neon-wanderer-3d',name='63 · Неоновый странник 3D')
            m['assets'].append('wanderer.glb')
            with zipfile.ZipFile(args.output/(m['id']+'.mvpreset'),'w',zipfile.ZIP_DEFLATED) as dst:
                for name in src.namelist():
                    if name!='manifest.json':
                        dst.writestr(name,src.read(name))
                dst.writestr('manifest.json',json.dumps(m,ensure_ascii=False))
                dst.writestr('wanderer.glb',binary)
