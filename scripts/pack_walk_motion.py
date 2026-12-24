from PIL import Image
import numpy as np, scipy.ndimage as nd
import json, math, pathlib
root=pathlib.Path('web'); raw=pathlib.Path('build/walk-bake')
configs=[]
sizes=[144,96,96,96,96,96,120,120]
for kind,n in enumerate(sizes):
 a=np.fromfile(raw/f'{kind}.rgba',np.uint8).reshape(n,280,224,4)
 removed=0; big=[]; ratios=[]
 for i,f in enumerate(a):
  opaque=f[:,:,3]>=128
  lab,count=nd.label(opaque,structure=np.ones((3,3)))
  hist=np.bincount(lab.ravel());hist[0]=0
  main=hist.argmax()
  ratios.append(float(hist[main]/hist.sum()))
  # Only discard disconnected tiny fragments. Keep the antialiased edge.
  for part in np.where((hist>0)&(hist<=24))[0]:
   if part==main:continue
   mask=lab==part
   if np.any(nd.binary_dilation(mask,iterations=2)&(lab==main)):continue
   f[nd.binary_dilation(mask,iterations=1)&(lab!=main),3]=0;removed+=int(hist[part])
  for part in np.where(hist>24)[0]:
   if part!=main:big.append((i,int(hist[part])))
 # Fixed crop for each identity; leave two transparent guard pixels.
 yy,xx=np.where(np.any(a[:,:,:,3]>0,axis=0))
 x0=max(0,int(xx.min())-2);x1=min(224,int(xx.max())+3)
 y0=max(0,int(yy.min())-2);y1=min(280,int(yy.max())+3)
 w=x1-x0;h=y1-y0;cols=12;rows=math.ceil(n/cols)
 atlas=np.zeros((rows*h,cols*w,4),np.uint8)
 for i,f in enumerate(a):atlas[(i//cols)*h:(i//cols+1)*h,(i%cols)*w:(i%cols+1)*w]=f[y0:y1,x0:x1]
 name=f'walk-motion-{kind}.webp'
 Image.fromarray(atlas).save(root/name,lossless=True,method=5,exact=True)
 frames=json.loads((raw/f'{kind}.json').read_text())
 configs.append(dict(name=name,count=n,cols=cols,w=w,h=h,x=x0,y=y0,frames=frames))
 print(kind, n, (x0,y0,w,h), 'min connected',round(min(ratios),4),'large parts',big[:12],len(big),'specks',removed,'KiB', (root/name).stat().st_size//1024,flush=True)
 (raw/f'{kind}-quality.json').write_text(json.dumps(dict(minConnected=min(ratios),large=big,removed=removed)))
(root/'walk-motion-data.js').write_text('// Generated from the original contact drawings and the fixed-length rig.\nexport const WALK_MOTION='+json.dumps(configs,separators=(',',':'))+';\nexport const WALK_MOTION_ASSETS=Object.freeze(WALK_MOTION.map(p=>p.name));\n')
