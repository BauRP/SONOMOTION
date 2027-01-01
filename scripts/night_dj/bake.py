import numpy as np,io,ctypes,sys
from PIL import Image
from scipy.spatial.transform import Rotation as R
from pathlib import Path
from hashlib import sha256

# Offline only. From this directory build with g++ -O3 -shared -fPIC draw.cpp -o draw.so
# then run python bake.py /path/to/01-glb.glb (numpy, scipy and Pillow).
data=Path(sys.argv[1]).read_bytes()
if sha256(data).hexdigest()!="2bb1c631d2cb29c03592fd927af7877c9183a5c9505a2057ab1f2eb984b34bd6":
 raise ValueError("This rig and buffer layout are specific to the supplied Night DJ mesh")
data=data[1444:]
ids=np.frombuffer(data,'i',14904).reshape(-1,3)
P=np.frombuffer(data,'f',3488*3,59616).reshape(-1,3).astype(float)
uv=np.frombuffer(data,'f',6976,1288848)
tex=np.array(Image.open(io.BytesIO(data[101472:])).convert('RGB'))
draw=ctypes.CDLL(str(Path(__file__).resolve().with_name('draw.so'))).draw
draw.restype=None
ptr=lambda a:ctypes.c_void_p(a.ctypes.data)
def frame(p,w=520,h=1120,scale=1090,top=.51):
 q=np.ascontiguousarray(p*[scale,-scale,1]+[w/2,scale*top,0],dtype='f')
 out=np.zeros((h,w,4),'B')
 draw(w,h,len(ids),ptr(ids),ptr(q),ptr(uv),ptr(tex),tex.shape[1],tex.shape[0],ptr(out))
 return Image.fromarray(out)

from PIL import ImageFilter
x,y,z=P.T
def smooth(x):
 a=np.clip(x,0,1)
 return (a*a*(3-2*a))[:,None]
def rot(p,center,r,w):
 return p+w*(r.apply(p-center)+center-p)
def spin(a,b,c):
 return R.from_euler('xyz',[a,b,c],degrees=True)
def align(a,b):
 a=a/np.linalg.norm(a);b=b/np.linalg.norm(b)
 return R.from_quat([*np.cross(a,b),1+a@b])
boundary=np.interp(y,[.05,.1,.15,.21,.27,.32],[.12,.103,.099,.092,.072,.071])+np.sign(x)*.005
arm=abs(x)>boundary
# Replace fused sleeve topology with fitted, articulated fabric loops.
ids=ids[~(arm[ids].any(1)&(y[ids].mean(1)>.029)&(y[ids].mean(1)<.31))]
orig=len(P)
points=[];faces=[];coords=[]
for d in [-1,1]:
 for i,(height,r) in enumerate([( .319,.002),(.313,.023),(.293,.038),(.269,.04),(.246,.038),(.222,.034),(.19,.031),(.163,.028),(.15,.027),(.14,.026),(.132,.026),(.122,.026),(.11,.027),(.091,.025),(.06,.021),(.04,.019),(.034,.02),(.025,.02),(.019,.021),(.016,.017)]):
  k=orig+len(points)
  ax=np.interp(height,[.012,.134,.279,.319],[d*.176+.004,d*.132+.005,d*.099,d*.086])
  az=np.interp(height,[.012,.134,.279],[.036,-.006,-.023])
  for j in range(25):
   a=j*np.pi/12
   points.append([ax+r*np.cos(a),height,az+1.15*r*np.sin(a)])
   coords.append([.03+.94*j/24,(tex.shape[0]+2+i*4)/(tex.shape[0]+84)])
   if i*j:
    b=k+j
    faces.extend([[b-1,b-26,b],[b,b-26,b-25]])
P=np.vstack([P,points]);x,y,z=P.T
arm=np.r_[arm,np.ones(len(points),bool)]
ids=np.array([*ids,*faces],dtype='i')
uv=uv.reshape(-1,2).copy()
uv[:,1]*=tex.shape[0]/(tex.shape[0]+84)
uv=np.vstack([uv,coords]).astype('f')
a=(np.arange(tex.shape[1])/tex.shape[1]-.03)/.94*2*np.pi
a=a[None,:]+np.sin(np.arange(84)[:,None]*.8)*.085
shade=(.55+.6*np.sin(a)+.46*np.cos(2*a+.5)**8+.27*np.cos(5*a)**12).clip(.4,2)
cloth=shade[:,:,None]*[21,30,49]
cloth[70:73]+=np.array([37,58,73])
tex=np.vstack([tex,cloth]).astype('B')

def pose(t):
 from math import sin,cos
 p=P.copy()
 for d in [-1,1]:
  sh=np.array([d*.099,.279,-.023])
  el=np.array([d*.132+.005,.134,-.006])
  wr=np.array([d*.176+.004,.012,.036])
  side=((x*d>0)&arm)[:,None].astype(float)
  side[:orig]*=smooth((.09-y[:orig])/.02)
  a=t+(0 if d==1 else np.pi)
  lift=.5+.5*sin(a)
  beat=cos(4*t+d*.64)
  u=align(el-sh,np.array([d*(.47+.49*lift),-.77+1.08*lift+.12*beat,.36+.19*cos(2*t)]))
  f=align(u.apply(wr-el),np.array([d*(.15+.47*sin(2*a+.7*d)),.43+.87*lift+.15*beat,.57+.18*cos(a)]))*u
  p=rot(p,wr,spin(-12+13*sin(4*t),-d*24,d*14*cos(4*t)),side*smooth((.021-y)/.029))
  p=rot(p,el,u.inv()*f,side*smooth((.158-y)/.045))
  p=rot(p,sh,u,side)
  p+=side*[0,.009*lift,0]
 p=rot(p,[0,.36,0],spin(4+5*sin(4*t-.4),-16*sin(2*t+.4),-6*cos(2*t)),smooth((y-.329)/.046)*smooth((.139-abs(x))/.05))
 p=rot(p,[0,.02,0],spin(2,14*sin(t+.6),6*sin(2*t-.3)),np.maximum(smooth(y/.18),arm[:,None]))
 return p+[.016*sin(2*t),.007*cos(4*t),0]
def get(j):
 f=frame(pose(j*2*np.pi/120),1024,768,1140,.65).resize((512,384),Image.Resampling.LANCZOS)
 alpha=f.getchannel("A").filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(.62))
 rim=np.maximum(0,np.array(alpha,dtype=float)-np.asarray(alpha.filter(ImageFilter.GaussianBlur(8)))).astype(float)
 grad=np.linspace(0,1,f.width)[None,:,None]
 rgb=np.asarray(f)[:,:,:3]*[1.1,1.04,1.12]+rim[:,:,None]*((1-grad)*[0,1,2]+grad*[2,.1,.76])
 f=Image.fromarray(rgb.clip(0,255).astype('B'));f.putalpha(alpha)
 return f
if __name__=='__main__':
 for k in range(2):
  im=Image.new('RGBA',(3072,3840))
  for i in range(60):
   # Check every original hand vertex in model space, including loop boundaries.
   hand=(abs(x[:orig])>.15)&(y[:orig]<.019)&(y[:orig]>-.09)
   posed=pose((i+60*k)*2*np.pi/120)
   if posed[:orig][hand,1].min()<=.08:raise ValueError("Hand too close to deck")
   f=get(i+60*k)
   l,t,r,b=f.getbbox()
   if l<3 or t<3 or r>509:raise ValueError(f"Clipping at frame {i+60*k}")
   im.paste(f,(i%6*512,i//6*384))
  im.save('../../web/dj-dance-%d.webp'%k,quality=89,method=4)
