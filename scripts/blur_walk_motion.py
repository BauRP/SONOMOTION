from PIL import Image,ImageFilter
import numpy as np,json,pathlib,math
root=pathlib.Path('web')
p=root/'walk-motion-data.js'
text=p.read_text();cs=json.loads(text.split('export const WALK_MOTION=')[1].split(';\n')[0])
for kind in [4,5,6]:
 c=cs[kind]; raw=np.fromfile(f'build/walk-bake/{kind}.rgba',np.uint8).reshape(c['count'],280,224,4)
 # Premultiplied colors before convolution, transparent padding for the halo.
 x=max(0,c['x']-10);y=max(0,c['y']-10);right=min(224,c['x']+c['w']+10);bottom=min(280,c['y']+c['h']+10)
 w=math.ceil((right-x)/2);h=math.ceil((bottom-y)/2);out=Image.new('RGBA',(c['cols']*w,math.ceil(c['count']/c['cols'])*h))
 for i,data in enumerate(raw):
  f=data[y:bottom,x:right].copy();a=f[:,:,3:4].astype(np.float32)/255;f[:,:,:3]=np.round(f[:,:,:3]*a).astype(np.uint8)
  q=np.array(Image.fromarray(f).filter(ImageFilter.GaussianBlur(2.8)).resize((w,h),Image.Resampling.BILINEAR))
  a=q[:,:,3:4].astype(np.float32);q[:,:,:3]=np.clip(np.round(q[:,:,:3].astype(np.float32)*255/np.maximum(a,1)),0,255).astype(np.uint8)
  out.paste(Image.fromarray(q),(i%c['cols']*w,i//c['cols']*h))
 name=f'walk-motion-blur-{kind}.webp';out.save(root/name,lossless=True,method=5)
 c['blur']={'name':name,'w':w,'h':h,'x':x,'y':y,'dw':right-x,'dh':bottom-y}
 print(name,(root/name).stat().st_size//1024,'KiB')
p.write_text('// Generated original-art motion frames.\nexport const WALK_MOTION='+json.dumps(cs,separators=(',',':'))+';\nexport const WALK_MOTION_ASSETS=Object.freeze(WALK_MOTION.flatMap(p=>p.blur?[p.name,p.blur.name]:[p.name]));\n')
