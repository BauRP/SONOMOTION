"""Offline gait study of the already licensed CMU BVH files in this repository.
Run from the repo root (NumPy only). No raw BVH is needed at runtime.
"""
from pathlib import Path
import re, numpy as np, math, json

ROOT=Path('references/human-animation/cmu')
FILES=['07_01','07_04','07_12','93_07']
def load_bvh(path):
    text=path.read_text();hier,motion=text.split('MOTION',1)
    toks=re.findall(r'[^\s{}]+|[{}]',hier);i=1;joints=[];channel_count=0
    def parse(parent=-1):
        nonlocal i,channel_count
        kind=toks[i];name=toks[i+1];i+=2
        if kind=='End':name=joints[parent]['name']+'End';assert toks[i]=='{'
        assert toks[i]=='{';i+=1
        ix=len(joints);joint=dict(name=name,parent=parent,offset=None,channels=[],indices=[]);joints.append(joint)
        while toks[i]!='}':
            keyword=toks[i]
            if keyword=='OFFSET':joint['offset']=np.array([float(x) for x in toks[i+1:i+4]]);i+=4
            elif keyword=='CHANNELS':
                n=int(toks[i+1]);joint['channels']=toks[i+2:i+2+n];joint['indices']=list(range(channel_count,channel_count+n));channel_count+=n;i+=2+n
            else:parse(ix)
        i+=1
    parse();lines=motion.strip().splitlines();frames=int(lines[0].split(':')[1]);dt=float(lines[1].split(':')[1])
    arr=np.array([[float(x) for x in l.split()] for l in lines[2:] if l.strip()]);assert arr.shape==(frames,channel_count)
    # Apply each source channel in its declared order; global FK, not local
    # Euler angles mistaken for world-space joint coordinates.
    positions=np.empty((frames,len(joints),3));rotations=np.empty((frames,len(joints),3,3))
    for k,j in enumerate(joints):
        translation=np.broadcast_to(j['offset'],(frames,3)).copy();local=np.broadcast_to(np.eye(3),(frames,3,3)).copy()
        for c,col in zip(j['channels'],j['indices']):
            axis='XYZ'.index(c[0]);v=arr[:,col]
            if c.endswith('position'):translation[:,axis]+=v;continue
            ca,sa=np.cos(np.deg2rad(v)),np.sin(np.deg2rad(v));a,b=(axis+1)%3,(axis+2)%3
            R=np.broadcast_to(np.eye(3),(frames,3,3)).copy();R[:,a,a]=R[:,b,b]=ca;R[:,a,b]=-sa;R[:,b,a]=sa
            local=local@R
        parent=j['parent']
        if parent<0:positions[:,k]=translation;rotations[:,k]=local
        else:positions[:,k]=positions[:,parent]+(rotations[:,parent]@translation[...,None])[...,0];rotations[:,k]=rotations[:,parent]@local
    return {j['name']:positions[:,k] for k,j in enumerate(joints)},dt,joints
def project(pos):
    center=pos['Hips'];direction=center[-1]-center[0];direction[1]=0;direction/=np.linalg.norm(direction)
    lateral=np.cross(direction,[0,1,0])  # perpendicular horizontal axis
    return {k:np.stack([v@direction,v[:,1],v@lateral],axis=1) for k,v in pos.items()}
if __name__=='__main__':
    for name in FILES:
        pos,dt,joints=load_bvh(ROOT/(name+'.bvh'));p=project(pos);print(name,len(p['Hips']),dt)
        for side in ('Left','Right'):
            x=p[side+'Foot'][:,0]-p['Hips'][:,0];peaks=[i for i in range(8,len(x)-8) if x[i]>=max(x[i-8:i+9]) and x[i]>np.quantile(x,.75)]
            print(side,'peaks',[(i,round(x[i],2),round(p[side+'Foot'][i,1],2)) for i in peaks])

# Selected complete measured strides. Left initial contact, right initial
# contact, following left contact. The clips in the repository have already
# been licensed and indexed; raw data are never included in these curves.
SELECTIONS={
    '07_01':(55,121,186),'07_04':(47,139,226),
    '07_12':(25,79,131),'93_07':(113,148,181),
}
FIELDS=['height','pelvisForward','pelvisDrop','shoulderForward','shoulderDrop',
        'torso','head','headRise','leftArm','rightArm','leftElbow','rightElbow',
        'leftWrist','rightWrist','lateralWeight','chestLateral','forwardTravel']
def cyclic(values,indices,center=True):
    """Fit low-frequency periodic descriptors after closing measurement drift."""
    v=np.interp(indices,np.arange(len(values)),values);v-=np.linspace(0,v[-1]-v[0],len(v))
    y=v[:-1];coeff=np.fft.rfft(y);coeff[5:]=0
    y=np.fft.irfft(coeff,n=len(y))
    return y-y.mean() if center else y
def ang(v):return np.arctan2(v[:,0],-v[:,1])
def derived(name):
    pos,dt,joints=load_bvh(ROOT/(name+'.bvh'));p=project(pos);a,m,b=SELECTIONS[name];u=np.linspace(0,1,49)
    indices=np.interp(u,[0,.5,1],[a,m,b]);root=p['Hips'];L=np.linalg.norm(pos['LeftUpLeg'][a]-pos['LeftLeg'][a])+np.linalg.norm(pos['LeftLeg'][a]-pos['LeftFoot'][a])
    hips=(p['LeftUpLeg']+p['RightUpLeg'])/2;shoulders=(p['LeftArm']+p['RightArm'])/2;neck=p['Neck1'];head=p['Head']
    data=[-root[:,1]/L,-(p['LeftUpLeg'][:,0]-hips[:,0])/L,-(p['LeftUpLeg'][:,1]-hips[:,1])/L,
        -(p['LeftArm'][:,0]-shoulders[:,0])/L,-(p['LeftArm'][:,1]-shoulders[:,1])/L,
        -np.arctan2(shoulders[:,0]-hips[:,0],shoulders[:,1]-hips[:,1]),
        -np.arctan2(head[:,0]-neck[:,0],head[:,1]-neck[:,1]),-(head[:,1]-root[:,1])/L]
    upper=[];elbows=[];wrists=[]
    for side in ('Left','Right'):
        upper.append(ang(p[side+'ForeArm']-p[side+'Arm']))
        fore=ang(p[side+'Hand']-p[side+'ForeArm'])
        elbows.append(np.clip(fore-upper[-1],0,1.15))
        wrist=ang(p[side+'FingerBase']-p[side+'Hand'])-fore
        wrists.append(np.clip(np.arctan2(np.sin(wrist),np.cos(wrist)),-.5,.5))
    # Front/rear measurements are used to infer the alternating weight shift
    # and shoulder counter-rotation, not to invent new front/back artwork.
    lateral=root[:,2]/L
    data.extend(upper+elbows+wrists+[lateral,(shoulders[:,2]-hips[:,2])/L,-root[:,0]/L])
    tracks=[]
    for k,values in enumerate(data):
        y=cyclic(values,indices,center=True)
        if 8<=k<=9:y/=max(.01,max(abs(y)))
        if 10<=k<=11:y/=max(.01,max(abs(y)))
        tracks.append(y)
    # Actual foot clearance and relative swing progression; each foot is
    # analysed in its own measured cycle, with the endpoints constrained.
    swing=[]
    right_end={'07_01':250,'07_04':313,'07_12':183,'93_07':214}[name]
    for side,start,end in [('Left',a,b),('Right',m,right_end)]:
        if end>=len(root):end=len(root)-1
        foot=p[side+'Foot'];x=foot[:,0]-root[:,0];toeoff=start+int(np.argmin(x[start:end]))
        # If a clip has no second complete right stride, use the measured
        # left shape rather than extrapolating missing source frames.
        if end==len(root)-1 and end<right_end:swing.append(swing[0]);continue
        q=np.linspace(0,1,25);idx=np.linspace(toeoff,end,25)
        xx=np.interp(idx,np.arange(len(x)),x);progress=np.clip((xx-xx[0])/max(.001,xx[-1]-xx[0]),0,1)
        progress=np.maximum.accumulate(progress)
        h=np.interp(idx,np.arange(len(x)),foot[:,1]);h=np.maximum(0,h-np.linspace(h[0],h[-1],len(h)));h/=max(.001,h.max())
        h[0]=h[-1]=0;progress[0]=0;progress[-1]=1
        swing.append(np.round(np.stack([progress,h],axis=1),5).tolist())
    return dict(source=name,frames=[a,m,b],period=round((b-a)*dt,5),stepLegRatio=round((root[b,0]-root[a,0])/2/L,4),track=np.round(np.stack(tracks,axis=1),6).tolist(),swing=swing)
def write_curves():
    curves=[derived(n) for n in FILES]
    Path('web/walk-gait-data.js').write_text('// Derived periodic gait descriptors, not raw BVH. CMU Graphics Lab Motion Capture Database (NSF EIA-0196217), https://mocap.cs.cmu.edu/; 07_01, 07_04, 07_12, 93_07. BVH conversion Bruce Hahn/cgspeed. See references/human-animation/manifest.json.\nexport const WALK_GAIT_FIELDS='+json.dumps(FIELDS,separators=(',',':'))+';\nexport const WALK_CAPTURE_GAITS='+json.dumps(curves,separators=(',',':'))+';\n')
if __name__=='__main__':write_curves()
