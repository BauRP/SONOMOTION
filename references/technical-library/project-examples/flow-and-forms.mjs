// Original SONOMOTION reference algorithms. Normalized units; not a runtime or fluid solver.
// liquid: path parameters; volume: parametric samples, not mesh topology.
// deform: merge target is common centroid; assembly target is per-piece final point.
// digital: previous/current normalized pixel samples for temporal effects.
function clamp(x){return Math.max(0,Math.min(1,x))}

function mix(a,b,t){return a+(b-a)*t}

function smooth(x){x=clamp(x);return x*x*(3-2*x)}

function hash(i){const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)}

function rot(x,y,a){const c=Math.cos(a),s=Math.sin(a);return [c*x-s*y,s*x+c*y]}

export function air(k,x,y,t){const r=Math.hypot(x,y),q=1/(.12+r*r),a=Math.sin(t*2+x*3+y*2),b=Math.cos(t*.7+y*3);switch(k){
case "wind":return [.35+.08*b,.04*a];
case "gust":return [.2+.65*Math.exp(-((x-t*.5)**2)/.12),.12*a];
case "draft":return [.6*Math.exp(-y*y/.04),.03*a];
case "eddy":return [-y*q*.12,x*q*.12];
case "whirl":return [-y*q*.22-x*.12,x*q*.22-y*.12];
case "tornado":return [-y*q*.35-x*.2,x*q*.35-y*.2+.15];
case "jet":return [.9*Math.exp(-y*y/(.03+.08*Math.abs(x))),.08*a];
case "turbulence":return [.25*Math.sin(y*6+t)+.08*b,.25*Math.cos(x*6-t)+.08*a];
case "updraft":return [-x*.15,-.65*Math.exp(-x*x/.2)];
case "shock":{const f=Math.exp(-((r-t*.7)**2)/.015)*.65;return r>1e-9?[x/r*f,y/r*f]:[0,0]}
default:throw RangeError(k)}}

export function liquid(k,u,t,seed=1){u=clamp(u);const p=t+seed*.173,a=2*Math.PI*u,w=Math.sin(a*2-p*2),z=Math.sin(a*5-p*3);switch(k){
case "drop":return [u*.1,.8*u*u,.04*(1+.3*u)];
case "jet":return [u*.65,.1-u*.8+.9*u*u,.025*(1-.4*u)];
case "stream":return [u,.08*Math.sin(a-p),.06+.015*z];
case "waterfall":return [.045*w,u,.12+.02*z];
case "fountain":return [.55*u,-1.2*u+1.2*u*u,.025*(1-u*.5)];
case "geyser":return [.07*w,-u*(.45+.55*Math.sin(p)**2),.035+.04*u];
case "whirlpool":{const r=.55*(1-u),q=a*3-p;return [r*Math.cos(q),r*Math.sin(q),-.5*u]}
case "funnel":{const r=.1+.45*(1-u),q=a*2-p;return [r*Math.cos(q),r*Math.sin(q),u]}
case "ripple":return [u,.045*Math.sin(24*u-p*5)*Math.exp(-2*u),0];
case "swell":return [u,.10*Math.sin(a-p),0];
case "surf":return [u+.08*Math.sin(a-p),.12*Math.cos(a-p)+.04*z,0];
case "breaker":return [u+.12*Math.sin(a-p),.1*w+.07*Math.max(0,z),.05*Math.max(0,z)];
case "foam":return [u,.03*w,.015+.025*hash(seed)*Math.max(0,z)];
case "bubble":return [.05*Math.sin(u*8+p),-u,.025+.02*u];
default:throw RangeError(k)}}

export function volume(k,u,v){u=clamp(u);v=clamp(v);const a=2*Math.PI*u,b=2*Math.PI*v,c=Math.cos(a),s=Math.sin(a);switch(k){
case "torus":return [(1+.28*Math.cos(b))*c,(1+.28*Math.cos(b))*s,.28*Math.sin(b)];
case "sphere":return [Math.sin(Math.PI*v)*c,Math.sin(Math.PI*v)*s,Math.cos(Math.PI*v)];
case "polyhedron":{const r=1-Math.abs(2*v-1),d=Math.abs(c)+Math.abs(s);return [r*c/d,r*s/d,2*v-1]}
case "wireframe":{const k=Math.min(11,Math.floor(u*12)),j=k%4,A=j===0||j===3?-1:1,B=j<2?-1:1,C=2*v-1;return k<4?[A,B,C]:k<8?[A,C,B]:[C,A,B]}
case "lattice":{const k=Math.min(8,Math.floor(u*9));return [k%3-1,Math.floor(k/3)-1,2*v-1]}
case "honeycomb":{const k=Math.min(5,Math.floor(u*6)),f=u*6-k,A=k*Math.PI/3,B=(k+1)*Math.PI/3;return [mix(Math.cos(A),Math.cos(B),f),mix(Math.sin(A),Math.sin(B),f),v]}
case "tunnel":return [c,s,4*v];
case "funnel":return [(.15+.85*v)*c,(.15+.85*v)*s,2*v];
case "doubleHelix":{const q=4*a+(v<.5?0:Math.PI);return [.4*Math.cos(q),.4*Math.sin(q),4*u-2]}
case "knot":return [(1+.35*Math.cos(3*a))*Math.cos(2*a),(1+.35*Math.cos(3*a))*Math.sin(2*a),.35*Math.sin(3*a)];
case "mobius":{const q=(v-.5)*.5;return [(1+q*Math.cos(a/2))*c,(1+q*Math.cos(a/2))*s,q*Math.sin(a/2)]}
default:throw RangeError(k)}}

export function mergedDrops(x,y,z,separation,radius=.55){const d1=Math.hypot(x-separation/2,y,z)-radius,d2=Math.hypot(x+separation/2,y,z)-radius,k=.18,h=clamp(.5+.5*(d2-d1)/k);return mix(d2,d1,h)-k*h*(1-h)}

export function deform(k,p,t,amount=.3,target=[0,0,0],id=0){const [x,y,z]=p,a=t*amount,b=amount*Math.sin(t);switch(k){
case "pulse":return p.map(v=>v*(1+b));
case "vibrate":return [x+amount*.1*Math.sin(24*t+id),y,z];
case "oscillate":return [x,y+b,z];
case "rotate":return [...rot(x,y,a),z];
case "precess":{const [xx,zz]=rot(x,z,.35),[X,Y]=rot(xx,y,a);return [X,Y,zz]}
case "twist":return [...rot(x,y,b*z),z];
case "bend":return [x+b*z*z,y,z];
case "compress":return [x,y*(1-.5*amount*(1+Math.sin(t))),z];
case "stretch":return [x*(1+.5*amount*(1+Math.sin(t))),y,z];
case "sway":return [x+b*z,y,z];
case "bounce":return [x,y+amount*Math.abs(Math.sin(t)),z];
case "fragment":return p.map((v,i)=>v+amount*clamp(t)*(hash(id+i)-.5));
case "merge":return p.map((v,i)=>mix(v,target[i],smooth(t)));
case "dissolve":return [...p,hash(id)>clamp(t)?1:0];
case "assemble":return p.map((v,i)=>mix(v,target[i],smooth((t-.2*hash(id))/.8)));
default:throw RangeError(k)}}

export function digital(k,x,y,t,seed=0,previous=0,current=1){const i=Math.floor(x*32),j=Math.floor(y*32),h=hash(i+131*j+seed),p=Math.floor(t*12);switch(k){
case "voxel":return [Math.floor(x*16)/16,Math.floor(y*16)/16,Math.floor(h*8)/8,1];
case "pointCloud":return [x,y,h,h>.65?1:0];
case "pixelFlow":return [((x+t*.12)%1+1)%1,y,h>.5?1:0,1];
case "hologram":return [x+.006*Math.sin(y*80+t*5),y,.4+.6*Math.sin(y*90-t*8)**2,.65];
case "scanlines":return [x,y,.4+.6*(j%2),1];
case "glitch":return [x+(hash(j+p)>.84?.09*Math.sin(p):0),y,h,1];
case "mosaic":return [(i+.5)/32,(j+.5)/32,h,1];
case "contour":return [x,y,Math.exp(-Math.abs(Math.sin(16*Math.hypot(x-.5,y-.5)-t*3))*12),1];
case "streak":return [x,y,Math.exp(-Math.abs(((x-t*.3)%1+1)%1-.5)*35),h];
case "trail":return [x,y,Math.max(clamp(current),clamp(previous)*.82),1];
case "afterimage":return [x,y,mix(clamp(current),clamp(previous),.7),1];
default:throw RangeError(k)}}
