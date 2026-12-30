from pathlib import Path
import numpy as np,re
from scipy.spatial.transform import Rotation
def channels(path,side):
 header,data=path.read_text().split('MOTION')
 names=re.findall(r'(?:ROOT|JOINT) (\w+)',header)
 offsets=re.findall(r'(?:ROOT|JOINT) (\w+)\s*\{\s*OFFSET (.*)',header)
 values=np.loadtxt(data.strip().splitlines()[2:])[:,3:].reshape(-1,len(names),3)
 def rot(key):
  return Rotation.from_euler('ZYX',values[:,names.index(side+key)],degrees=True)
 def offset(key):
  return np.fromstring(dict(offsets)[side+key],sep=' ')
 clavicle=rot('Shoulder')
 upper=clavicle*rot('Arm')
 fore=upper*rot('ForeArm')
 def unit(v):return v/np.linalg.norm(v,axis=1)[:,None]
 arm=unit(upper.apply(offset('ForeArm')))
 lower=unit(fore.apply(offset('Hand')))
 bone=unit(clavicle.apply(offset('Arm')))
 return np.column_stack([np.arccos(-arm[:,1]),bone[:,1],bone[:,2],np.arccos(np.clip((arm*lower).sum(1),-1,1))])
# Extract only low frequency timing of elevation and elbow flexion.
# Discard translation, scale, orientation, and all per-frame samples.
if __name__ == '__main__':
 root=Path(__file__).resolve().parents[2]/'human-animation'/'cmu'
 for name in ['05_03','05_11','93_03']:
  for side in ('Left','Right'):
   angles=channels(root/(name+'.bvh'),side)[:,[0,3]]
   centered=angles-angles.mean(0)
   # Match the velocity and displacement across the loop by blending
   # out the measured offset at both ends before fitting four harmonics.
   values=centered*np.hanning(len(angles))[:,None]
   coeff=np.fft.rfft(values,axis=0)[1:5]*2/len(values)
   print(name,side,np.round(np.column_stack([coeff.real,-coeff.imag]),4).ravel().tolist())
