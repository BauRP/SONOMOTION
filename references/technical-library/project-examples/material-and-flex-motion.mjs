// Original SONOMOTION reference algorithms; normalized coordinates, seconds, radians.
// Analytical visual models, not motion capture, full CFD/solid physics, rigging or rasterization.
function cap(v,a=0,b=1){return Math.min(b,Math.max(a,v))}

function frac(v){return v-Math.floor(v)}

function smooth(v){v=cap(v);return v*v*(3-2*v)}

function rand(i){return frac(Math.sin(i*127.1+78.233)*43758.5453)}

export function dance(kind,t,beat=0,id=0){
 const p=t*Math.PI*2,hit=cap(beat),u=frac(t),side=Math.sin(p),shift=.16*side;
 const pose={root:[0,.02*Math.cos(2*p),0],feet:[[-.13,0,0],[.13,0,0]],shoulders:[0,0],elbows:[0,0],wrists:[0,0],torso:0};
 switch(kind){
 case "weight":pose.root[0]=shift;pose.feet[side<0?0:1][1]=.025*Math.abs(side);break;
 case "step":{const leg=u<.5?0:1,q=frac(2*u);pose.feet[leg]=[(leg?1:-1)*(.13+.12*Math.sin(Math.PI*q)),.09*Math.sin(Math.PI*q),.15*Math.sin(2*Math.PI*q)];pose.root[0]=shift;pose.elbows=[.4*side,-.4*side];break}
 case "shoulder":pose.shoulders=[.13*Math.sin(p),-.13*Math.sin(p)];pose.torso=.04*Math.cos(p);break;
 case "wave":pose.shoulders=[.35*Math.sin(p),.35*Math.sin(p-2.4)];pose.elbows=[.7*Math.sin(p-.8),.7*Math.sin(p-3.2)];pose.wrists=[.4*Math.sin(p-1.6),.4*Math.sin(p-4)];break;
 case "ballet":{const q=.5+.5*Math.cos(p);pose.feet=[[-.12,0,0],[.13+.26*q,.35*q,.21*q]];pose.root[0]=-.07*q;pose.shoulders=[-.8*q,.8*q];pose.elbows=[.18,.18];pose.torso=.18*q;break}
 case "dj":pose.shoulders=[-.25,.3+.25*side];pose.elbows=[.6+.3*hit,.6];pose.wrists=[.3*Math.cos(p),.2*hit];pose.root[1]+=.045*hit;break;
 case "sway":pose.root[0]=.09*Math.sin(p+id*.91);pose.torso=.12*Math.sin(p+id*.91);pose.shoulders=[.08*side,-.08*side];break;
 case "crowd":{const q=p*(.75+.5*rand(id+4))+rand(id+7)*6.28;pose.root[0]=.07*Math.sin(q);pose.root[1]=.04*Math.max(0,Math.sin(q*2))*hit;pose.shoulders=[.6*Math.max(0,Math.sin(q)),.6*Math.max(0,Math.sin(q+.7))];pose.elbows=[.7,.5];break}
 default:throw RangeError(kind)}
 return pose;
}

export function viscous(kind,x,y,t,temperature=.5,field=0){
 const table={lava:[.35,1.5,.5,.08,1],magma:[.6,2,.6,.12,1],resin:[.09,4,.65,.03,0],wax:[.14,3,.45,.04,0],honey:[.18,2.8,.7,.03,0],syrup:[.27,2.2,.55,.05,0],oil:[.7,.8,.42,.02,0],gel:[.06,4.8,.7,.17,0],slime:[.12,3.8,.65,.22,0],mercury:[.88,1.1,.96,.01,0],metal:[.42,1.4,.93,.025,1],ferro:[.3,1.6,.8,.05,0]};
 const a=table[kind];if(!a)throw RangeError(kind);
 const [speed,viscosity,reflectivity,elasticity,hot]=a,heat=cap(temperature),f=cap(field),v=speed*(.3+.7*heat),phase=8*x+3*y-t*v;
 const ridge=Math.sin(phase)*Math.cos(6*y+t*v*.7),thermal=hot?cap(heat+.25*ridge):0;
 const magnetic=kind==="ferro"?f*Math.max(0,Math.cos(12*x)*Math.cos(12*y))**5:0;
 return {velocity:[v*(.2+.2*ridge)/viscosity,v*(.3+.1*Math.cos(phase))/viscosity],height:.12*ridge/viscosity+elasticity*Math.sin(5*x-t)*Math.sin(4*y)+magnetic*.32,roughness:cap(1-reflectivity+.1*ridge),emission:thermal**3,viscosity:viscosity/(.6+.8*heat),reflectivity};
}

export function thermal(kind,x,y,t,heat=.6,seed=1){
 const h=cap(heat),n=rand(seed+Math.floor(x*41)+97*Math.floor(y*41)),p=frac(t*.4+rand(seed+3)),crack=cap(1-Math.abs(Math.sin(11*x+3*Math.sin(7*y)))/.13);
 const pulse=.65+.35*Math.sin(t*4+n*6.28)**2;
 switch(kind){
 case "ember":return {alpha:cap(n*h*pulse),emission:h*pulse*(.4+.6*n),offset:[0,-.05*p]};
 case "brand":return {alpha:1,emission:h*crack*pulse,offset:[0,0]};
 case "ashAir":return {alpha:(1-p)*.6,emission:0,offset:[.06*Math.sin(5*p+seed),-.4*p]};
 case "ashBed":return {alpha:cap(.25+.75*n-h*.2),emission:0,offset:[0,0]};
 case "scale":return {alpha:cap(n*(1-h*.3)),emission:.2*h*crack,offset:[.008*Math.sin(seed),0]};
 case "cracks":return {alpha:crack,emission:crack*h*pulse,offset:[0,0]};
 case "char":return {alpha:smooth(h*t*.35+n*.2),emission:.12*h*crack,offset:[0,0]};
 case "melt":return {alpha:smooth(h*t*.45),emission:h*.4,offset:[.02*Math.sin(x*8),.18*smooth(h*t*.45)]};
 case "boil":{const r=.03+.08*p;return {alpha:cap(1-Math.abs(Math.hypot(x-.5,y-.5)-r)/.01)*(1-p),emission:0,offset:[0,-.2*p]}}
 case "evaporate":return {alpha:h*(1-p),emission:0,offset:[.07*Math.sin(p*7+seed),-.55*p]};
 case "shimmer":return {alpha:h,emission:0,offset:[.025*h*Math.sin(y*25-t*8),.009*h*Math.sin(x*19-t*3)]};
 default:throw RangeError(kind)}
}

export function electric(kind,t,id=0,level=.5){
 const a=cap(level),p=t*6.283185307179586,seed=rand(id+1),phase=p+seed*6.28;
 let points=[],alpha=a;
 switch(kind){
 case "arc":case "filament":{const bend=kind==="arc"?.12:.05;points=Array.from({length:25},(_,i)=>{const u=i/24;return [u,bend*Math.sin(Math.PI*u)*Math.sin(u*36+phase)+bend*.3*Math.sin(Math.PI*u)*Math.sin(u*71-phase)]});break}
 case "corona":{const angle=seed*6.28;points=Array.from({length:12},(_,i)=>{const r=.18+i/11*(.04+.08*a);return [r*Math.cos(angle+.16*Math.sin(i*.8+phase)),r*Math.sin(angle+.16*Math.sin(i*.8+phase))]});alpha*=.5+.5*Math.sin(phase*2)**2;break}
 case "ball":case "sphere":{const r=kind==="ball"?.18:.27;points=Array.from({length:49},(_,i)=>{const q=i/48*2*Math.PI;return [r*(1+.08*Math.sin(5*q+phase))*Math.cos(q),r*(1+.08*Math.sin(5*q+phase))*Math.sin(q)]});if(kind==="ball")points=points.map(([x,y])=>[x+.12*Math.sin(p*.2),y+.06*Math.cos(p*.3)]);break}
 case "pulse":{const q=frac(t*2+seed);points=[[q-.08,0],[q,.06*a],[q+.08,0]];alpha*=Math.sin(Math.PI*q);break}
 case "magnetic":{const l=.12+.18*seed;points=Array.from({length:65},(_,i)=>{const q=i/64*2*Math.PI,r=l*Math.sin(q)**2;return [r*Math.cos(q),r*Math.sin(q)]});break}
 default:throw RangeError(kind)}
 return {points,alpha:cap(alpha)};
}

export function granular(kind,id,t,wind=.2){
 const table={sand:[.004,.04,.28,.18],dune:[.004,.02,.1,.07],gravel:[.025,.1,.8,.35],pebble:[.045,.15,.6,.4],rubble:[.065,.06,1,.2],sawdust:[.012,.12,.23,.07],shaving:[.04,.18,.18,.04],pellet:[.017,.09,.52,.42],grain:[.009,.08,.35,.24],scree:[.045,.3,.85,.24],slide:[.05,.5,.68,.05]};
 const cfg=table[kind];if(!cfg)throw RangeError(kind);
 const [radius,slope,g,bounce]=cfg,seed=rand(id+1),u=frac(Math.max(0,t)*.6+seed),x0=rand(id+44),w=cap(wind);
 const x=frac(x0+u*(slope+w*.09)),floor=.78-slope*x+.06*Math.sin(x*8),y0=.14+.2*rand(id+71),fall=Math.sqrt(Math.max(0,2*(floor-y0)/g)),elapsed=u*2;
 let y=y0+g*elapsed*elapsed/2,velocity=g*elapsed;
 if(elapsed>=fall){const q=elapsed-fall,v=g*fall*bounce,flight=2*v/g;if(q<flight){y=floor-v*q+g*q*q/2;velocity=-v+g*q}else{y=floor;velocity=0}}
 if(kind==="dune"){y=floor-.09*Math.sin(x*11-t*.1);velocity=0}
 return {position:[x,Math.min(floor,y)],velocity:[slope+w*.09,velocity],radius:radius*(.6+.8*seed),angle:(kind==="shaving"?5:2)*u+seed*6.28};
}

export function strands(kind,t,wind=.4,id=0,count=16){
 const settings={strand:[.32,.11,1.4,0],curl:[.3,.1,2.2,.09],bang:[.18,.05,1.8,.02],braid:[.5,.08,1.5,.025],tail:[.48,.18,1.2,.04],beard:[.15,.04,2,.015],moustache:[.11,.05,2,.03],mane:[.42,.16,1.2,.045],fur:[.065,.018,2.5,.006],feather:[.26,.06,1.6,.02],wing:[.55,.16,1.1,.04]};
 const cfg=settings[kind];if(!cfg)throw RangeError(kind);const [len,flex,freq,curl]=cfg,n=Math.max(2,Math.min(64,Math.floor(count)||2)),w=cap(wind),phase=t*freq+id*.87;
 const points=Array.from({length:n+1},(_,i)=>{const u=i/n,amp=u*u;const curlX=curl*Math.sin(u*6.28*(kind==="curl"?3:2))*u;const x=flex*w*amp*Math.sin(phase-u*3)+curlX;const y=len*u;const z=kind==="braid"?curl*Math.sin(u*18+id*2.094)*u:curl*.3*Math.sin(u*9+phase)*amp;return [x,y,z]});
 if(kind==="moustache")for(const q of points){const y=q[1];q[1]=q[0]*.45;q[0]=y*(id%2?1:-1)}
 if(kind==="wing")for(const q of points){const y=q[1];q[0]+=y*(id%2?1:-1);q[1]=y*.35*Math.sin(phase)}
 return {points,width:kind==="feather"?.035:kind==="wing"?.08:kind==="fur"?.003:.012};
}

export function flexible(kind,u,v,t,wind=.5){
 u=cap(u);v=cap(v);const w=cap(wind),p=t*2.1;
 const sheet={flag:[1,.5,1.5,.1],banner:[.6,1,1.1,.08],sail:[.8,1.1,.6,.19],curtain:[1,1,1.4,.09],scarf:[1,.2,2,.07],cape:[.9,1,1.1,.15],ribbon:[1,.08,2.6,.07],fringe:[.07,.22,3,.03],tassel:[.09,.18,2.4,.04]};
 if(sheet[kind]){const [sx,sy,freq,amp]=sheet[kind],anchor=kind==="flag"||kind==="ribbon"||kind==="scarf"?u:v;let z=amp*w*anchor*Math.sin(u*9+v*4-p*freq);if(kind==="sail")z+=.22*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*w;if(kind==="curtain")z+=.04*Math.sin(u*24)*v;return {point:[sx*u,sy*v,z],pinned:anchor===0}}
 if(["cord","rope","chain","cable"].includes(kind)){const sag={cord:.07,rope:.15,chain:.23,cable:.10}[kind];return {point:[u,sag*4*u*(1-u),.07*w*Math.sin(Math.PI*u)*Math.sin(p-u*4)],pinned:u===0||u===1,linkAngle:kind==="chain"?Math.atan(sag*4*(1-2*u)):0}}
 if(kind==="net"||kind==="web"){const a=kind==="web"?u*2*Math.PI:0,r=kind==="web"?v:0;const x=kind==="web"?r*Math.cos(a):u,y=kind==="web"?r*Math.sin(a):v,anchor=kind==="web"?Math.sin(Math.PI*v):Math.sin(Math.PI*u)*Math.sin(Math.PI*v);return {point:[x,y,.09*w*anchor*Math.sin(p+u*4+v*3)],pinned:kind==="web"?v===0||v===1:u===0||u===1||v===0||v===1}}
 throw RangeError(kind);
}

export function softBody(kind,x,y,t,pressure=.4){
 const h=cap(pressure),p=t*4,r=Math.hypot(x,y),q=Math.exp(-r*r*5),wave=Math.sin(r*13-p),k={jelly:[.23,.8],rubber:[.14,.6],sponge:[.28,.18],pillow:[.2,.12],balloon:[.12,.4],film:[.025,.8],shell:[.17,.5],fold:[.1,.3],wave:[.12,.85]}[kind];
 if(!k)throw RangeError(kind);const [amp,elastic]=k,press=h*amp*q,osc=amp*elastic*wave*(1-cap(r));
 let dx=x*(press*.5+osc*.2),dy=-press+osc*.35,dz=osc;
 if(kind==="balloon"||kind==="shell"){dx=x*(h*amp+osc);dy=y*(h*amp+osc)}
 if(kind==="film")dz=amp*Math.sin(x*10+p)*Math.sin(y*8-p)*(1-cap(r));
 if(kind==="fold")dz=amp*h*Math.sin(x*22+p)*q;
 if(kind==="sponge")dy=-press*(1+.12*Math.sin(x*31)*Math.sin(y*31));
 return [x+dx,y+dy,dz];
}

export function transform(kind,x,y,t,amount=.5){
 const u=smooth(t*cap(amount)),n=rand(Math.floor(x*60)+91*Math.floor(y*60)),r=Math.hypot(x-.5,y-.5),edge=cap(1-r/.7);
 let mask=0,offset=[0,0],roughness=.5;
 switch(kind){
 case "crystal":mask=cap((u-r+.13*Math.cos(Math.atan2(y-.5,x-.5)*6))*12);roughness=.2;break;
 case "freeze":mask=cap((u-y+.13*n)*10);roughness=.18;break;
 case "thaw":mask=1-cap((u-y+.13*n)*10);offset=[0,.03*u*(1-mask)];roughness=.3;break;
 case "condense":mask=cap((u-n)*8)*Math.max(0,Math.sin(x*70)*Math.sin(y*70));roughness=.14;break;
 case "dry":mask=1-cap((u-edge+.15*n)*10);roughness=.8-.3*mask;break;
 case "swell":mask=u*edge;offset=[(x-.5)*mask*.2,(y-.5)*mask*.2];break;
 case "dissolve":mask=1-cap((u-n)*9);offset=[.025*u*Math.sin(y*18),-.03*u*(1-mask)];break;
 case "erode":mask=1-cap((u*.8-edge+.17*n)*8);offset=[0,.05*u*(1-mask)];roughness=.8;break;
 case "oxidize":mask=cap((u-n)*6);roughness=.25+.65*mask;break;
 case "delaminate":mask=cap((u-y+.1*Math.sin(x*15))*9);offset=[.05*mask*Math.sin(x*8),-.07*mask];break;
 default:throw RangeError(kind)}
 return {mask:cap(mask),offset,roughness:cap(roughness)};
}
