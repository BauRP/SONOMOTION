// SONOMOTION original reference algorithms: normalized units, no assets or dependencies.
const T=2*Math.PI,C=x=>Math.max(0,Math.min(1,x)),L=(a,b,u)=>a+(b-a)*u,F=x=>x-Math.floor(x),E=x=>{x=C(x);return x*x*(3-2*x);},R=n=>F(Math.sin(n*127.1+311.7)*43758.5453);
export function keyframe(keys,t,loop=false){if(!keys.length)throw Error('empty keys');const a=keys[0],b=keys.at(-1),span=b.t-a.t;if(loop&&span>0)t=a.t+F((t-a.t)/span)*span;if(t<=a.t)return a.v.slice();if(t>=b.t)return b.v.slice();const i=keys.findIndex(k=>k.t>t),l=keys[i-1],r=keys[i],u=(t-l.t)/(r.t-l.t);return l.v.map((v,j)=>L(v,r.v[j],l.ease==='smooth'?E(u):u));}
export function blendPose(a,b,w,mask=[]){if(a.length!==b.length)throw Error('pose size');return a.map((v,i)=>L(v,b[i],C(w*(mask[i]??1))));}
export function layeredPose(base,layers){return layers.reduce((p,l)=>blendPose(p,l.pose,l.weight,l.mask),base.slice());}
export function musicDevice(k,t,{level=0,wave=0,beat=0,frequency=2,rpm=33.333}={}){const a=C(level),b=C(beat),p=C(t/180);switch(k){
case 'vinyl':return {angle:t*rpm*T/60,grooveRadius:L(.95,.32,p)};
case 'needle':return {pivot:L(-.15,-.62,p),vibration:.004*wave};
case 'cassette':case 'reels':{const q=k==='cassette'?1.2:1,s=k==='cassette'?.09:.14,feed=Math.sqrt(.04+q*(1-p)),take=Math.sqrt(.04+q*p);return {feedRadius:feed,takeRadius:take,tapeSpeed:s,feedOmega:s/feed,takeOmega:s/take};}
case 'meter':return {angle:L(-1.1,1.1,Math.log10(1+9*a))};
case 'speaker':return {offset:.12*wave,coneScale:1+.05*a};
case 'keys':return {depth:.07*a,returnDepth:.07*a*(1-b)};
case 'string':return {points:Array.from({length:33},(_,i)=>[i/32,.05*a*Math.sin(Math.PI*i/32)*Math.sin(t*T*frequency)])};
case 'drum':return {radial:Array.from({length:17},(_,i)=>[i/16,.1*b*(1-(i/16)**2)*Math.sin(t*T*frequency)])};
default:throw Error('device');}}
export function fogDensity(k,x,y,t,{depth=1,mask=1}={}){const noise=(u,v)=>.5+.24*Math.sin(u*9+v*5)+.16*Math.sin(u*17-v*11),n=noise(x-t*.035,y),d=Math.max(0,depth);let q;switch(k){
case 'ground':q=.85*Math.exp(-Math.max(0,y)*7)*n;break;
case 'forest':q=.7*(1-Math.exp(-d))*n*C(mask);break;
case 'water':q=.7*Math.exp(-Math.abs(y-.1)*12)*noise(x-t*.08,y*3);break;
case 'mountain':q=.75*(1-Math.exp(-d*.4))*(.5+.5*C(y));break;
case 'smog':q=.6*(1-Math.exp(-d*.8))*(.65+.35*n);break;
case 'gaps':q=.8*n*(1-C(mask));break;default:throw Error('fog');}return C(q);}
export function underwater(k,x,y,t,seed=0){switch(k){
case 'bubbles':{const a=F(t*.32+R(seed));return {x:x+.035*Math.sin(a*9+seed),y:y-a*.8,radius:.01+.025*a,alpha:1-a};}
case 'suspension':return {x:F(x+t*.015+Math.sin(t+seed)*.015),y:F(y-t*.009),alpha:.2+.3*R(seed)};
case 'sunrays':return {intensity:Math.exp(-Math.max(0,y)*2.8)*Math.max(0,Math.cos((x-.4-y*.17)*22))**8};
case 'caustics':return {intensity:Math.exp(-Math.abs(Math.sin(x*24+t*2+Math.sin(y*15))+Math.sin(y*21-t*1.3+Math.sin(x*18)))*9)};
case 'kelp':return {x:x+.12*y*y*Math.sin(t*1.4-y*3+seed),y};
case 'distortion':return {x:x+.012*Math.sin(y*28+t*3),y:y+.008*Math.sin(x*21-t*2)};
default:throw Error('underwater');}}
export function plantMotion(k,t,u,seed=0){u=C(u);const p=t*1.7+seed*.83;switch(k){
case 'grass':return [u*u*.14*Math.sin(p-u*2),-u];
case 'branch':return [u*.4+u*u*.08*Math.sin(p*.55-u),-u*.8];
case 'leaf':return [u*.14*Math.cos(p*2+u*5),u*.06*Math.sin(p*2+u*5)];
case 'bud':{const a=u*T,r=.05+.15*E(t/3);return [r*Math.cos(a),r*Math.sin(a)];}
case 'root':{const l=Math.min(u,E(t/4));return [.22*l*Math.sin(seed+l*7),l];}
case 'vein':return {intensity:Math.exp(-Math.pow((u-F(t*.3))*12,2))};
default:throw Error('plant');}}
export function materialSample(k,x,y,z=0){const n=R(Math.floor(x*117)*31+Math.floor(y*117)*17+Math.floor(z*117)*7),s=.5+.5*Math.sin(x*37+y*4+z*9);switch(k){
case 'steel':return {color:[.55,.58,.62],metalness:1,roughness:.1,height:0};
case 'aluminum':return {color:[.65,.67,.69],metalness:1,roughness:.22+.16*s,height:.002*s,anisotropy:.75};
case 'copper':return {color:[.67-.23*n,.29+.12*n,.12+.17*n],metalness:.95-.35*n,roughness:.25+.4*n,height:.009*n};
case 'rust':{const r=C((n-.35)*2);return {color:[L(.4,.5,r),L(.42,.15,r),L(.44,.05,r)],metalness:1-r,roughness:.3+.6*r,height:.02*r};}
case 'obsidian':return {color:[.035,.03,.05],metalness:0,roughness:.13+.12*n,height:.004*n};
case 'stone':{const b=.5+.5*Math.sin(y*60+Math.sin(x*8)*3+z*8);return {color:[.25+.3*b,.23+.27*b,.2+.23*b],metalness:0,roughness:.8,height:.035*b};}
case 'crystal':{const a=Math.floor(F((x+y*.7+z*.2)*4)*5)/4;return {color:[.55+.28*a,.65+.2*a,.85],metalness:0,roughness:.08,transmission:.7,ior:1.55,height:.04*a};}
default:throw Error('material');}}
export function optics(k,{x=.5,y=.5,depth=1,t=0,near=.5,far=8,velocity=[0,0],light=[.7,.3]}={}){switch(k){
case 'focus':{const focal=L(near,far,E(t));return {focal,blur:Math.min(.15,Math.abs(1/Math.max(.01,depth)-1/Math.max(.01,focal))*.06)};}
case 'bokeh':{const r=Math.min(.12,Math.abs(1/Math.max(.01,depth)-1/Math.max(.01,near))*.05);return Array.from({length:16},(_,i)=>{const a=i*2.399963229728653,q=r*Math.sqrt((i+.5)/16);return [x+q*Math.cos(a),y+q*Math.sin(a),1/16];});}
case 'motion':return Array.from({length:8},(_,i)=>[x-velocity[0]*i/7*.025,y-velocity[1]*i/7*.025,1/8]);
case 'exposure':return Array.from({length:24},(_,i)=>[x-velocity[0]*i/23*.4,y-velocity[1]*i/23*.4,Math.exp(-i/8)]);
case 'flare':return [.35,.7,1.2].map((r,i)=>[.5+(.5-light[0])*r,.5+(.5-light[1])*r,.35/(i+1)]);
case 'fisheye':{const dx=x-.5,dy=y-.5,r=Math.hypot(dx,dy),q=r?Math.atan(r*2.2)/(2.2*r):1;return [.5+dx*q,.5+dy*q];}
default:throw Error('optics');}}
export function mechanism(k,t,{radius=.2,speed=2,teeth=24,ratio=2}={}){const a=t*speed,c=Math.cos(a),s=Math.sin(a);switch(k){
case 'pendulum':return {angle:.6*s,bob:[radius*Math.sin(.6*s),radius*Math.cos(.6*s)]};
case 'spring':return {length:1+.2*c*Math.exp(-Math.max(0,t)*.2),coils:12};
case 'gear':return {driver:a,follower:-a/ratio,teeth,followerTeeth:Math.round(teeth*ratio)};
case 'piston':{const rod=radius*3;return {crank:[radius*c,radius*s],slider:radius*c+Math.sqrt(rod*rod-(radius*s)**2)};}
case 'lever':return {left:[-radius*c,-radius*s],right:[radius*2*c,radius*2*s]};
case 'hinge':return {angle:.5+.5*s,end:[radius*Math.cos(.5+.5*s),radius*Math.sin(.5+.5*s)]};
case 'turbine':return {angle:a,blades:12,pitch:.42};
case 'propeller':return {angle:a,blades:3,pitch:.3};
case 'fan':return {angle:a,blades:5,pitch:.12};
case 'flywheel':return {angle:a,inertia:radius*radius*.5};
case 'tracks':{const q=1+T*radius;return {offset:F(t*speed*radius/q),pathLength:q,sprocketAngle:a};}
case 'conveyor':return {offset:F(t*speed*radius),rollerAngle:a};
default:throw Error('mechanism');}}
