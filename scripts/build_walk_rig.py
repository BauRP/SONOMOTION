"""Extract compact articulated sprites from the project's own eight drawings.
Run from repository root: python scripts/build_walk_rig.py
Requires Pillow and NumPy. No new external images or runtime dependencies.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, math, json

ROOT=Path('web')
# Source coordinates: hip/knee/ankle, shoe crop and outsole toe/heel,
# near shoulder/elbow/wrist, hand box, torso/coat outline. Frame zero
# is used only as texture reference; the extreme contact pose is not replayed.
NAMES=['hero','collared-male','bob-girl','sweater-male','bag-girl','ponytail-girl','male-1','male-2']
# Every identity is calibrated in its own native drawing coordinates.
DEFS=[
 dict(legs=[[[70,145],[52,188],[36,230]],[[82,145],[104,188],[124,225]]], shoes=[([0,222,49,254],[10,239],[42,248]),([110,220,143,254],[105,247],[136,232])], arm=[[83,70],[93,106],[100,139]], hand=[94,137,109,155], hips=[76,145], edge=[[57,76],[59,101],[55,126],[58,145],[90,145],[95,129],[93,101],[95,77]], hem=150, head=1.07, stride=49, armSwing=.26, widths=[14,11,10,8]),
 dict(legs=[[[70,148],[53,189],[34,232]],[[85,148],[105,190],[123,228]]], shoes=[([3,226,48,255],[8,239],[40,249]),([110,221,143,254],[103,248],[138,233])], arm=[[81,72],[94,110],[101,142]], hand=[95,139,109,157], hips=[77,148], edge=[[61,76],[58,101],[52,134],[58,149],[93,150],[98,134],[91,102],[93,77]], hem=151,head=1.07,stride=47,armSwing=.24,widths=[13,10,10,8]),
 dict(legs=[[[72,151],[64,189],[45,227]],[[86,151],[106,190],[126,226]]], shoes=[([10,218,58,254],[17,242],[48,248]),([110,220,146,254],[107,248],[140,231])], arm=[[82,74],[96,111],[101,138]], hand=[96,136,108,153], hips=[79,151], edge=[[65,76],[58,107],[56,136],[54,160],[108,164],[99,139],[96,104],[93,77]], hem=165,head=1.06,stride=43,armSwing=.20,widths=[8.5,6.5,6,5.5]),
 dict(legs=[[[70,148],[52,190],[34,232]],[[84,148],[104,190],[124,228]]], shoes=[([3,226,49,255],[8,239],[41,249]),([109,222,144,254],[103,248],[138,233])], arm=[[81,72],[94,110],[101,142]], hand=[95,140,109,157], hips=[77,148], edge=[[61,76],[58,101],[53,134],[57,149],[93,150],[98,134],[91,102],[93,77]], hem=151,head=1.08,stride=46,armSwing=.25,widths=[13,10,10,8]),
 dict(legs=[[[65,151],[49,190],[31,227]],[[83,151],[104,191],[124,226]]], shoes=[([0,219,46,254],[8,242],[36,249]),([106,218,145,254],[106,248],[135,232])], arm=[[72,76],[62,108],[47,136]], hand=[40,131,54,148], hips=[75,151], edge=[[60,76],[57,105],[51,137],[49,161],[107,162],[116,131],[105,107],[92,78]], hem=162,head=1.06,stride=42,armSwing=.16,widths=[8.5,6,6,5]),
 dict(legs=[[[70,148],[52,190],[34,231]],[[84,148],[105,191],[123,227]]], shoes=[([2,225,48,254],[8,240],[41,249]),([109,220,142,254],[103,248],[138,233])], arm=[[83,78],[95,112],[101,142]], hand=[94,139,109,157], hips=[77,148], edge=[[60,80],[57,104],[53,134],[57,149],[93,151],[99,133],[95,106],[96,80]], hem=151,head=1.06,stride=46,armSwing=.24,widths=[13,10,10,8]),
 dict(legs=[[[76,141],[52,184],[32,224]],[[87,141],[104,181],[133,220]]], shoes=[([0,216,48,248],[3,230],[35,246]),([115,211,156,248],[121,244],[153,228])], arm=[[90,65],[105,103],[112,135]], hand=[104,129,122,150], hips=[81,141], edge=[[57,68],[56,99],[58,135],[59,143],[106,146],[135,131],[144,93],[120,68]], hem=146,head=1.08,stride=48,armSwing=.25,widths=[14,11,10,8]),
 dict(legs=[[[77,137],[51,181],[31,218]],[[88,136],[105,177],[134,212]]], shoes=[([0,211,49,243],[3,230],[39,240]),([117,203,158,243],[125,237],[155,218])], arm=[[65,72],[50,98],[36,116]], armUpper=[[87,68],[99,96]], attach=[84,70], hand=[25,111,40,130], pocket=[73,111,91,127], hips=[81,137], edge=[[56,67],[58,97],[55,132],[56,144],[112,147],[135,130],[130,94],[111,66]], hem=147,head=1.08,stride=48,armSwing=.22,widths=[14,11,10,8])
]
S=2
def rgba(im): return np.asarray(im.convert('RGBA'),dtype=np.float32)/255
def norm(v):
 v=np.asarray(v,dtype=float);return v/max(1e-6,np.linalg.norm(v))
def bilinear(a,x,y):
 h,w=a.shape[:2];x=np.clip(x,0,w-1.001);y=np.clip(y,0,h-1.001);ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);u=(x-ix)[...,None];v=(y-iy)[...,None]
 # Interpolate premultiplied colours; transparent white source pixels must
 # not create a new white fringe during rotation, sampling or head scaling.
 def premul(z):
  return np.concatenate((z[...,:3]*z[...,3:4],z[...,3:4]),axis=-1)
 out=(1-v)*((1-u)*premul(a[iy,ix])+u*premul(a[iy,ix+1]))+v*((1-u)*premul(a[iy+1,ix])+u*premul(a[iy+1,ix+1]))
 out[...,:3]/=np.maximum(out[...,3:4],1e-8)
 return out
def img(a):return Image.fromarray(np.clip(np.round(a*255),0,255).astype('uint8'),'RGBA')
# Each contour is calibrated in the existing original drawing. Key only
# matte near dark hair or clothing, never the light face, bare legs, collar,
# white shirt or white sneakers. The ponytail's enclosed gap is opaque in the
# source; proximity to transparent pixels alone would miss it.
HAIR=[(34,80,51,54,37),(34,79,52,53,38),(30,82,58,53,38),
      (33,78,52,49,35),(34,80,74,53,41),(30,80,72,52,36),
      (17,79,38,57,23),(16,78,35,57,22)]
# (anchor x, anchor y, rigid head end, neck transition end, rest pitch,
# head lowering). Positive pitch raises the gaze in the left-facing art.
HEAD_JOINTS=[(73,59,51,69,-.074,0),(73,62,54,70,.025,0),
 (77,62,55,72,.045,0),(62.5,52,52,64,-.12,0),
 (70,65,57,75,-.060,0),(74,59,51,70,-.018,0),
 (76,44,40,59,.035,0),(76,43,41,60,-.083,0)]
def clean_source(source,i,d):
 a=rgba(source).copy();h,w=a.shape[:2];Y,X=np.mgrid[:h,:w]
 lum=a[:,:,:3].mean(axis=2);neutral=np.ptp(a[:,:,:3],axis=2)<.16
 top,right,end,left,leftend=HAIR[i]
 hair=(Y<=top)|((X>=right)&(Y<=end))|((X<=left)&(Y<=leftend))
 if i==4:hair&=~((Y>=65)&(X<90))
 if i==0:hair&=~((X>=66)&(X<=81)&(Y>=34))
 # Remove the specifically verified white opening behind the ponytail
 # and the opaque fringe under the long hair, while protecting the neck.
 gap=np.zeros((h,w),bool)
 polys={0:[[(84,43),(90,43),(93,51),(85,52),(81,49)]],
        4:[[(91,42),(110,45),(116,61),(110,71),(98,76),(89,74),(89,69),(98,66),(104,53)]],
        5:[[(85,30),(91,36),(94,45),(94,50),(99,59),(105,64),(112,68),(109,73),(96,73),(95,68),(98,61),(92,56),(88,54),(77,53),(76,50),(82,44)],
           [(98,36),(117,43),(123,58),(116,69),(108,72),(106,68),(113,60),(110,49)]]}
 for poly in polys.get(i,[]):
  mask=Image.new('1',(w,h));ImageDraw.Draw(mask).polygon(poly,fill=1);gap|=np.asarray(mask,dtype=bool)
 # General wardrobe fringe: only near white pixels bordering dark fabric
 # and transparent space. Exclude articulated skin and all shoe areas.
 hand=d['hand'];garment=(Y>=max(80,d['shoulder'][1] if 'shoulder' in d else 80))&(Y<min(s[0][1] for s in d['shoes'])-3)
 garment&=~((Y>=hand[1]-4)&(Y<=hand[3]+3)&(X>=hand[0]-5)&(X<=hand[2]+5))
 garment&=~((Y>=111)&(Y<=157)&(X<58))
 if i in (2,4):garment&=Y<d['hem']
 air=np.zeros((h,w),bool);best=np.full((h,w),np.inf);donor=np.zeros((h,w,3),float)
 # Search a small neighbourhood with no wraparound at the image borders.
 pad=4;pa=np.pad(a,((pad,pad),(pad,pad),(0,0)),constant_values=0);pl=pa[:,:,:3].mean(axis=2)
 for dy in range(-3,4):
  for dx in range(-3,4):
   if not (dx or dy) or dx*dx+dy*dy>13:continue
   v=pa[pad+dy:pad+dy+h,pad+dx:pad+dx+w];l=pl[pad+dy:pad+dy+h,pad+dx:pad+dx+w]
   air|=v[:,:,3]<.12
   score=dx*dx+dy*dy+.1*l
   take=(v[:,:,3]>.72)&(l<.51)&(score<best)
   best[take]=score[take];donor[take]=v[take,:3]
 has=np.isfinite(best)
 # White-matte coverage solved against adjacent original dark colour.
 # Fully white residue becomes transparent; antialiased ink keeps its
 # original coverage and hue instead of a white border.
 matte=(a[:,:,3]>.015)&neutral&(((hair&air&has)&(lum>.60))|((garment&air&has)&(lum>.87))|(gap&(lum>.59)))
 if np.any(matte):
  ref=np.where(has[:,:,None],donor,np.array([.23,.23,.23]))
  lref=ref.mean(2)
  coverage=np.clip((1-lum)/np.maximum(.15,1-lref),0,1)
  # A matte whose true coverage is smaller than half a source pixel is
  # transparent, not a second visible contour.
  coverage=np.where((coverage<.13)|(gap&(lum>.79)),0,coverage)
  # Do not key the same antialias twice if the source already has alpha.
  a[matte,3]=np.minimum(a[:,:,3],coverage)[matte]
  a[matte,:3]=ref[matte]
 # Remove only isolated faint specks left by the old matte, keeping any
 # hair wisps connected to the opaque ink. Do not erode the silhouette.
 solid=np.pad(a[:,:,3]>.55,1);support=np.zeros((h,w),bool)
 for dy in range(3):
  for dx in range(3):support|=solid[dy:dy+h,dx:dx+w]
 a[(hair|gap)&(~support)&(a[:,:,3]<.38),3]=0
 # The reserve drawing has a stray bright cutout tooth under the chin,
 # outside of the collar. Clip just the projecting remnant.
 if i==3:
  # The old collar had a horizontal projecting slab on its front edge.
  # Follow the actual neck-to-sweater contour: trim the slab, with a
  # one-pixel antialiased transition and no repeated horizontal edge.
  front=np.interp(Y,[59,60,61,62,63,64,65],[58.5,60.1,61.7,62.2,62.6,62.5,62.5])
  band=(Y>=59)&(Y<=65)&(X<64)
  a[band,3]*=np.clip(X[band]+.5-front[band],0,1)
 a[a[:,:,3]<.008]=0
 return a
def texture_strip(a,A,B,half0,half1,arm=False,side=None,target=None,qmin=.09):
 # A straight, round-ended texture strip in local coordinates. At runtime
 # rotate it about its anatomical joint; only the two endpoint caps overlap.
 A=np.array(A,float);B=np.array(B,float);sourceL=np.linalg.norm(B-A);L=sourceL if target is None else target;axis=norm(B-A);normal=np.array([axis[1],-axis[0]])
 cap0=half0*.90;cap1=half1*.90;pad=2
 r=math.ceil(max(half0,half1)+pad);top=math.ceil(cap0+pad);bottom=math.ceil(L+cap1+pad)
 W=2*r;H=top+bottom;yy,xx=np.mgrid[0:H*S,0:W*S];x=(xx+.5)/S-r;y=(yy+.5)/S-top
 q=np.clip(y/L,0,1);half=half0+(half1-half0)*q
 cap=np.where(y<0,cap0,np.where(y>L,cap1,1))
 radial=np.where(y<0,-y,np.where(y>L,y-L,0))/cap
 alpha=np.clip((1-np.sqrt((x/half)**2+radial**2))*half*S+.5,0,1)
 if side is not None:alpha*=.55+.45*np.clip(np.minimum(np.abs(y),np.abs(y-L))/5,0,1)
 # Sample the original connected opaque cross-section for each row. Preserve
 # fabric and shading without stretching the silhouette into its neighbor.
 out=np.zeros((H*S,W*S,4),float)
 for row in range(H*S):
  q0=float(np.clip(y[row,0]/L,qmin,.93));center=A+(B-A)*q0
  ds=np.linspace(-max(half0,half1)*1.65,max(half0,half1)*1.65,100)
  sample=bilinear(a,center[0]+normal[0]*ds,center[1]+normal[1]*ds)
  ok=sample[:,3]>.70
  if side is not None:
   xx0=center[0]+normal[0]*ds
   # Limit the opposite leg only at the top where the original thighs overlap.
   if q0<.23 and A[1]<170:ok &= (xx0<side[1]+2) if side[0]==0 else (xx0>side[1]-2)
  runs=np.split(np.flatnonzero(ok),np.where(np.diff(np.flatnonzero(ok))!=1)[0]+1)
  runs=[z for z in runs if len(z)>=3]
  if runs:
   band=min(runs,key=lambda z:(min(abs(ds[z])), -len(z)))
   low,high=ds[band[0]],ds[band[-1]]
   if high-low<2: low,high=-max(2,half0*.4),max(2,half0*.4)
  else:low,high=-half0*.4,half0*.4
  uu=np.clip(x[row]/(half[row]+1e-6)*.5+.5,0,1);d=low+(high-low)*uu
  color=bilinear(a,center[0]+normal[0]*d,center[1]+normal[1]*d)
  # Nearest opaque center is used only if a source pixel lies outside the
  # drawn cloth at a manual mask boundary. Never carry other alpha fragments.
  opaque=sample[ok,:3] if np.any(ok) else a[(a[:,:,3]>.9),:3]
  base=np.median(opaque,axis=0)
  color[:,:3]=np.where((color[:,3]>.5)[:,None],color[:,:3],base)
  # modest edge ink, matching the source material rather than black tubes.
  ink=np.clip((abs(x[row])/half[row]-.87)*5,0,1)*.22
  color[:,:3]*=(1-ink[:,None]);out[row,:,:3]=color[:,:3];out[row,:,3]=alpha[row]
 return img(out),[r,top],L
def rot_piece(a,box,pivot,angle):
 # Inverse-map a crop about its real ankle/wrist. Return pivot in tile.
 x0,y0,x1,y1=box;cx,cy=pivot;ca,sa=math.cos(angle),math.sin(angle)
 pts=[((x-cx)*ca-(y-cy)*sa,(x-cx)*sa+(y-cy)*ca) for x in (x0,x1) for y in (y0,y1)]
 left=math.floor(min(p[0] for p in pts))-2;right=math.ceil(max(p[0] for p in pts))+2
 top=math.floor(min(p[1] for p in pts))-2;bottom=math.ceil(max(p[1] for p in pts))+2
 yy,xx=np.mgrid[0:(bottom-top)*S,0:(right-left)*S];u=(xx+.5)/S+left;v=(yy+.5)/S+top
 x=cx+ca*u+sa*v;y=cy-sa*u+ca*v
 out=bilinear(a,x,y)
 out[:,:,3]*=(x>=x0)&(x<x1)&(y>=y0)&(y<y1)
 return img(out),[-left,-top]
def torso(a,d):
 h,w=a.shape[:2];source=img(a);mask=Image.new('L',(w*S,h*S));draw=ImageDraw.Draw(mask)
 # Keep the original face, hair and neck; restrict the lower coat/skirt to
 # the body, preventing old sleeve/hand silhouettes from remaining behind.
 edge=d['edge'];poly=[(0,0),(w,0),(w,edge[-1][1]-9),edge[-1],*reversed(edge[4:7]),edge[3],edge[2],edge[1],edge[0],(0,edge[0][1]-9)]
 draw.polygon([(int(x*S),int(y*S)) for x,y in poly],fill=255)
 uv=np.asarray(mask,dtype=float)/255
 yy,xx=np.mgrid[0:d['hem']*S,0:w*S];X=(xx+.5)/S;Y=(yy+.5)/S
 # Enlarge the head gently around the neck, with the scale returning to
 # exactly one below the neck. Hair stays part of the original silhouette.
 weight=np.clip((72-Y)/22,0,1);weight=weight*weight*(3-2*weight)
 sc=1+(d['head']-1)*weight;cx=d['hips'][0];neck=d.get('headScalePivot',57)
 srcx=cx+(X-cx)/sc;srcy=neck+(Y-neck)/sc
 out=bilinear(a,srcx,srcy);out[:,:,3]*=uv[:out.shape[0]]
 # Remove the stationary palms from the original upper-body crop. Near a
 # bag/coat, replace the skin region with adjacent original cloth only
 # inside the actual torso. Outside that contour the pixels are transparent.
 boxes=[d['hand']]+([d['pocket']] if 'pocket' in d else [])
 if d['hips'][0]>78:boxes.append([17,111,46,139])
 else:boxes.append([40,130,57,155])
 for x0,y0,x1,y1 in boxes:
  m=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)&(out[:,:,3]>.1)
  if not np.any(m):continue
  # Source original static hand is bright; preserve dark garment/bag pixels.
  lum=out[:,:,:3].mean(axis=2);skin=m&(lum>.49)
  if not np.any(skin):continue
  inner=(abs(X-d['hips'][0])<18)&(Y<d['hem']-6)
  if (x0,y0,x1,y1)==tuple(d['hand']):skin=m
  take=skin&inner
  if np.any(take):
   rep=bilinear(a,np.clip(X+11,0,a.shape[1]-2) if 'pocket' in d else np.clip(X-7,0,a.shape[1]-2),np.clip(Y-5,64,d['hem']-8))
   out[take]=rep[take]
  out[skin&~inner,3]=0
 # Keep the neck and shoulders connected; do not include cropped legs.
 return img(out)
def hull(points):
 p=sorted(set(tuple(v) for v in points))
 def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 lower=[]
 for v in p:
  while len(lower)>=2 and cross(lower[-2],lower[-1],v)<=0:lower.pop()
  lower.append(v)
 upper=[]
 for v in reversed(p):
  while len(upper)>=2 and cross(upper[-2],upper[-1],v)<=0:upper.pop()
  upper.append(v)
 return [list(v) for v in lower[:-1]+upper[:-1]]
def pack(pieces):
 # Fixed packing in rows, transparent gutters to prevent texture bleed.
 x=y=2;row=0;W=1024;coords={}
 for name,(im,piv) in pieces.items():
  if x+im.width+2>W:x=2;y+=row+4;row=0
  coords[name]=[x,y,im.width,im.height,piv[0],piv[1]];x+=im.width+4;row=max(row,im.height)
 H=y+row+2;sheet=Image.new('RGBA',(W,H))
 for k,(im,_) in pieces.items():sheet.paste(im,tuple(coords[k][:2]))
 # Crop unused right margin (at least 2 px).
 end=max(v[0]+v[2]+2 for v in coords.values());return sheet.crop((0,0,end,H)),coords
EYES=[[61,39,243,226,219],[55,41,233,233,233],[62,36,232,232,232],[53,33,199,199,199],[57,40,227,227,227],[56,36,230,230,230],[60,24,204,204,204],[59,23,204,204,204]]
result=[]
for i,(name,d) in enumerate(zip(NAMES,DEFS)):
 source=Image.open(ROOT/f'walk-{name}.webp').convert('RGBA')
 if i<6:source=source.crop((0,0,160,260))
 if i>=6:d['headScalePivot']=0 # these original hairstyles already reach the top row
 a=clean_source(source,i,d);body=torso(a,d)
 # Restrict the neck mesh to the actual opaque contour, not 160 empty
 # pixels of canvas. This prevents compressed/inverted mesh corners.
 _,_,top,bottom,_,_=HEAD_JOINTS[i];ba=np.asarray(body)[max(0,int((top-2)*S)):int((bottom+2)*S),:,3]
 columns=np.flatnonzero(np.any(ba>2,axis=0));bridge=[max(0,columns[0]/S-2),min(source.width,(columns[-1]+1)/S+2)]
 pieces={'body':(body,[0,0]),'faceRef':(img(a).crop((0,0,source.width,72)).resize((source.width*S,72*S),Image.Resampling.NEAREST),[0,0])};legs=[]
 # Two legs have the same anatomical lengths; the contact source drawings
 # differ in perspective, not in the actor's actual skeleton.
 lengths=np.mean([[np.linalg.norm(np.asarray(J[u+1])-J[u]) for u in (0,1)] for J in d['legs']],axis=0)
 # Use the same properly flattened front shoe for both feet: matching shoes,
 # identical cuff heights, and no second deformed back shoe.
 box,toe,heel=d['shoes'][0];angle=-math.atan2(heel[1]-toe[1],heel[0]-toe[0])
 shoe,pivot=rot_piece(a,box,d['legs'][0][2],angle)
 ar=np.asarray(shoe);yy,xx=np.where(ar[:,:,3]>=128);pts=[]
 for col in sorted(set(xx)):
  floor=yy[xx==col].max()
  if floor/S-pivot[1]>1:pts.append([float((col+.5)/S-pivot[0]),float((floor+.5)/S-pivot[1])])
 if not pts:raise RuntimeError(name+' shoe')
 pts=hull(pts)
 def shade(im,gain):
  a=np.array(im);a[:,:,:3]=np.round(a[:,:,:3].astype(float)*gain).astype('uint8');return Image.fromarray(a)
 for j,J in enumerate(d['legs']):
  A,B,C=J;w0,w1,w2,w3=d['widths'];w0*=.97 if j else 1
  t,p,L=texture_strip(a,A,B,w0,w1,side=(j,d['hips'][0]),target=lengths[0],qmin=.20)
  pieces[f'thigh{j}']=(shade(t,.88) if j else t,p)
  t,p,M=texture_strip(a,B,C,w1,w3,side=(j,d['hips'][0]),target=lengths[1])
  pieces[f'shin{j}']=(shade(t,.88) if j else t,p)
  pieces[f'shoe{j}']=(shade(shoe,.90) if j else shoe,pivot)
  base=np.array(t);opaque=base[base[:,:,3]>220,:3]
  color=np.median(opaque,axis=0)*(0.88 if j else 1)
  legs.append(dict(lengths=[round(L,5),round(M,5)],sole=pts,widths=[w0,w1,w3],base=[int(v) for v in color]))
 A,B,C=d['arm'];aw=[9.5,9.0,7.8,9.0,8.0,9.4,10.5,9.3][i]
 ew=[6.8,6.6,5.8,6.6,5.8,6.7,7.7,6.3][i];ww=4.6 if i in (2,4,7) else 5.2
 AU,BU=d.get('armUpper',[A,B]);t,p,L=texture_strip(a,AU,BU,aw,ew);pieces['upperArm']=(t,p)
 t,p,M=texture_strip(a,B,C,ew,ww);pieces['forearm']=(t,p)
 # The near hand rotation reference is the actual forearm direction.
 angle=math.pi/2-math.atan2(C[1]-B[1],C[0]-B[0]);hand,piv=rot_piece(a,d['hand'],C,angle);pieces['hand']=(hand,piv)
 sheet,coords=pack(pieces);file=f'walk-rig-{i}.webp';sheet.save(ROOT/file,lossless=True,method=5)
 eye=EYES[i];sc=d['head'];pivot=d.get('headScalePivot',57);ey=pivot+(eye[1]-pivot)*sc
 ex=d['hips'][0]+(eye[0]-d['hips'][0])*sc
 result.append(dict(eye=[ex,ey,*eye[2:]],name=file,width=sheet.width,height=sheet.height,parts=coords,legs=legs,hips=d['hips'],shoulder=d.get('attach',A),armLengths=[round(L,5),round(M,5)],stride=d['stride']+8,armSwing=d['armSwing'],head=d['head'],headScalePivot=pivot,headJoint=HEAD_JOINTS[i],headBridge=bridge,**({'neckFit':{'collar':[68.5,61],'length':7.5,'forward':.5,'line':[[48,64],[58,62],[67,59],[76,56.5],[88.5,64]],'topEdges':[54,71.5],'frontBase':[62.2,61.5],'napeBase':[76,56.5]}} if i==3 else {}),sourceHeight=source.height,sourceWidth=source.width,scale=S))
 print(name,sheet.size,(ROOT/file).stat().st_size,flush=True)
(ROOT/'walk-rig-data.js').write_text('// Generated from original character drawings by scripts/build_walk_rig.py.\nexport const WALK_RIG='+json.dumps(result,separators=(',',':'))+';\nexport const WALK_RIG_ASSETS=Object.freeze(WALK_RIG.map(p=>p.name));\n')
