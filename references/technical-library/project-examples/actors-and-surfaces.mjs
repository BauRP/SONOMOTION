// Original SONOMOTION reference algorithms; normalized coordinates, seconds, radians.
// Procedural visual references, not motion-capture, full physics, topology or rendering.
function clamp(v,a=0,b=1){return Math.min(b,Math.max(a,v))}

function mix(a,b,t){return a+(b-a)*t}

function ease(t){t=clamp(t);return t*t*(3-2*t)}

function hash(i){const n=Math.sin(i*127.1+78.2)*43758.5453;return n-Math.floor(n)}

function fract(x){return x-Math.floor(x)}

function distanceSegment(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a[0]-q*dx,y-a[1]-q*dy)}

export function gait(k,t,side=0,heading=0,nextHeading=Math.PI/2){
 const table={walk:[1.1,.55,.10,.62,1],brisk:[1.6,.65,.13,.58,1],run:[2.3,.9,.26,.39,1],backward:[1.05,.42,.12,.64,-1],sidestep:[1.2,.45,.12,.60,1],turn:[1.1,.23,.12,.62,1],redirect:[1.25,.55,.14,.62,1],stop:[1.1,.5,.1,.65,1]};
 const cfg=table[k];if(!cfg)throw RangeError(k);
 const [freq,stride,lift,stance,sign]=cfg,stop=k==="stop"?1-ease(t):1,clock=k==="stop"?Math.min(t,1)*freq:freq*t,p=fract(clock+side*.5),swing=p>=stance,u=swing?(p-stance)/(1-stance):p/stance;
 const foot=(swing?mix(-.5,.5,ease(u)):mix(.5,-.5,u))*stride*sign*stop;
 const yaw=k==="turn"?heading+nextHeading*ease(t):k==="redirect"?heading+(nextHeading-heading)*ease(t):heading;
 const x=k==="sidestep"?foot:side===0?-.11:.11,z=k==="sidestep"?0:foot;
 return {foot:[x,swing?lift*Math.sin(Math.PI*u)*stop:0,z],contact:!swing||stop===0,yaw,rootSpeed:freq*stride*sign*stop,arm:-.45*Math.sin(2*Math.PI*p)*stop,pelvis:.035*Math.cos(4*Math.PI*p)*stop};
}

export function handAction(k,t,side=1){const p=fract(t),a=Math.sin(2*Math.PI*p),q=ease(p),strike=Math.exp(-((p-.45)**2)/.004);
 switch(k){
 case "mic":return {palm:[.1*side,.4,.1],grip:.85,wrist:.1,fingers:[.8,.9,.9,.85,.7]};
 case "regrip":return {palm:[.1*side,.4,.1+.04*a],grip:.6+.35*Math.cos(2*Math.PI*p),wrist:.2*a,fingers:[.4+.3*a,.8,.9,.85,.7]};
 case "key":return {palm:[.2*side,.22-.035*strike,.2],grip:.2,wrist:.03*strike,fingers:[.1,.15+.7*strike,.2,.2,.25]};
 case "knob":return {palm:[.25*side,.18,.3],grip:.6,wrist:side*mix(-.7,.7,q),fingers:[.65,.6,.3,.2,.2]};
 case "drum":return {palm:[.3*side,.25-.2*strike,.3],grip:.8,wrist:-.7*strike,fingers:[.7,.8,.8,.8,.7]};
 case "string":return {palm:[.15*side,.2,.3+.04*a],grip:.35,wrist:.12*a,fingers:[.3,.5+.35*a,.4,.3,.3]};
 case "clap":return {palm:[side*(.04+.26*(1-strike)),.35,.28],grip:.1,wrist:side*.15,fingers:[.15,.1,.1,.1,.1]};
 default:throw RangeError(k)}
}

export function animalMotion(k,t,id=0,position=[0,0],velocity=[1,0],neighbors=[]){const p=t*2*Math.PI+id*.79;
 if(k==="quadruped")return {legs:[0,.5,.5,0].map(o=>Math.sin(p+o*2*Math.PI)),body:.06*Math.sin(2*p)};
 if(k==="tail")return {joints:Array.from({length:6},(_,i)=>.14*(i+1)*Math.sin(p-i*.45))};
 if(k==="flap")return {wings:[.8*Math.sin(p*2),-.8*Math.sin(p*2)],lift:.15*Math.cos(p*2)};
 if(k==="glide")return {wings:[.12+.08*Math.sin(p*.25),-.12-.08*Math.sin(p*.25)],lift:0};
 if(k==="flock"||k==="fish"){let sx=0,sy=0,ax=0,ay=0,cx=0,cy=0,n=0;for(const b of neighbors.slice(0,64)){const dx=b.position[0]-position[0],dy=b.position[1]-position[1],d=Math.hypot(dx,dy);if(d<=1e-8||d>1)continue;cx+=dx;cy+=dy;ax+=b.velocity[0]-velocity[0];ay+=b.velocity[1]-velocity[1];if(d<.2){sx-=dx/(d*d+.01);sy-=dy/(d*d+.01)}n++}const vx=velocity[0]+(n?.12*cx/n+.2*ax/n:0)+.07*sx,vy=velocity[1]+(n?.12*cy/n+.2*ay/n:0)+.07*sy,m=Math.max(1,Math.hypot(vx,vy));return {velocity:[vx/m,vy/m],tail:k==="fish"?.4*Math.sin(p*2):0}}
 if(k==="butterfly")return {position:[.1*Math.sin(p*.7),.08*Math.sin(p*1.1)],wings:[Math.sin(p*4),-Math.sin(p*4)]};
 if(k==="firefly")return {position:[.1*Math.sin(p*.31),.1*Math.cos(p*.43)],alpha:Math.max(0,Math.sin(p*.7))**4};
 throw RangeError(k)
}

export function surfaceMark(k,x,y,{seed=1,edge=.5,contact=1,time=0}={}){const r=Math.hypot(x-.5,(y-.5)*1.4),n=hash(Math.floor(x*80)+137*Math.floor(y*80)+seed);
 switch(k){
 case "scratch":return clamp(1-distanceSegment(x,y,[.17,.22],[.8,.76])/.012)*(.6+.4*n);
 case "fingerprint":return clamp(1-r/.36)*(.5+.5*Math.cos(r*155+Math.atan2(y-.5,x-.5)*2))**5;
 case "dust":return clamp((1-edge)*(.4+.6*n));
 case "peel":return clamp((.25-edge+.12*n)*6);
 case "drip":return Math.exp(-((x-.5-.018*Math.sin(y*16))**2)/.0004)*clamp((time-y)*5);
 case "crack":return clamp(1-Math.abs(x-.48-.035*Math.sin(y*22)-.012*Math.sin(y*61))/.009);
 case "shoe":return r<.35&&Math.abs(x-.5)<.17?contact*(fract(y*18)<.52?1:.25):0;
 case "wet":return clamp(1-r/.35)*contact*Math.exp(-Math.max(0,time)*.5);
 default:throw RangeError(k)}
}

export function mechanism(k,t,u=0,level=.5){const a=t*2*Math.PI;u=clamp(u);level=clamp(level);
 switch(k){
 case "gear":return {driver:a,driven:-a*12/20,teeth:[12,20]};
 case "piston":{const r=.2,l=.7;return {position:r*Math.cos(a)+Math.sqrt(l*l-r*r*Math.sin(a)**2),crank:[r*Math.cos(a),r*Math.sin(a)]}}
 case "pendulum":return {angle:.45*Math.cos(a*.4),length:.8};
 case "fan":return {angles:Array.from({length:5},(_,i)=>a*2+i*2*Math.PI/5)};
 case "cable":return {point:[u,.22*4*u*(1-u)+.025*Math.sin(a-u*8)*Math.sin(Math.PI*u)]};
 case "pipe":return {point:[u,.3*Math.sin(Math.PI*u)],flow:fract(u-t*.25)};
 case "flask":return {surface:[u,.5+.025*level*Math.sin(u*12-a)],bubble:[.5+.1*Math.sin(a),1-fract(t*.4)]};
 case "panel":return {needle:-1.1+2.2*level,indicator:level>.7?1:0};
 case "truss":return {nodes:[[0,0],[u,.35],[u,0]],segments:[[0,1],[1,2],[0,2]]};
 default:throw RangeError(k)}
}

export function fracture(k,p,t,id=0,target=[0,0],origin=[.5,.5]){const q=clamp(t),h=hash(id+9),dx=p[0]-origin[0],dy=p[1]-origin[1],r=Math.hypot(dx,dy)||1;
 switch(k){
 case "glass":return {point:[p[0]+dx/r*q*(.1+.5*h),p[1]+dy/r*q*(.1+.5*h)],angle:q*(h-.5)*5,opacity:1};
 case "stone":return {point:[p[0]+(h<.5?-1:1)*q*.08,p[1]+q*q*.15],angle:q*(h-.5)*.6,opacity:1};
 case "edge":return {point:[p[0]+q*(h-.5)*.2,p[1]+.6*q*q],angle:q*5*h,opacity:1-q};
 case "disassemble":return {point:[mix(p[0],target[0],ease(q)),mix(p[1],target[1],ease(q))],angle:0,opacity:1};
 case "panels":return {point:[p[0]+dx*q,p[1]+dy*q+.4*q*q],angle:q*(h-.5)*3,opacity:1};
 case "magnet":{const a=ease(clamp((q-.15*h)/.85));return {point:[mix(p[0],target[0],a),mix(p[1],target[1],a)],angle:(1-a)*h,opacity:1}}
 case "restore":return {point:[mix(p[0],target[0],ease(q)),mix(p[1],target[1],ease(q))],angle:0,opacity:ease(q)};
 default:throw RangeError(k)}
}

export function drawing(k,x,y,t,{light=.5,mask=1,edge=.05,seed=0}={}){const p=fract(t),n=hash(Math.floor(x*96)+137*Math.floor(y*96)+seed);
 switch(k){
 case "cel":return {shade:light<.35?.25:light<.7?.65:1};
 case "frames":return {frame:Math.floor(t*12),time:Math.floor(t*12)/12};
 case "outline":return {alpha:clamp(1-Math.abs(edge+.003*Math.sin(x*77+t*3))/.012)};
 case "hatch":return {alpha:light<.7&&fract((x+y)*45)<.15+(.7-light)*.5?mask:0};
 case "watercolor":return {alpha:clamp(mask*(.65+.35*n)*(1-.3*clamp(edge*10))),bleed:.006*n};
 case "halftone":return {alpha:Math.hypot(fract(x*28)-.5,fract(y*28)-.5)<.48*Math.sqrt(1-clamp(light))?mask:0};
 case "cutout":return {angle:.08*Math.sin(2*Math.PI*p),offset:[.012*Math.sin(t*3),.01*Math.cos(t*2)]};
 case "silhouette":return {alpha:clamp(mask),shade:0};
 default:throw RangeError(k)}
}

export function atmosphere(k,x,y,t,seed=0){const n=(Math.sin(x*12+t*.4+seed)+Math.sin(y*15-x*5)+Math.sin(x*31+y*29-t*.2))/3;
 switch(k){
 case "cloud":return {alpha:clamp((n+.25)*1.4),offset:[t*.012,0]};
 case "steam":return {alpha:clamp((1-y)*(.4+.3*n)),offset:[.03*Math.sin(y*7+t),-t*.09]};
 case "evaporation":return {alpha:clamp(1-y)*Math.max(0,n),offset:[.02*Math.sin(t+x*6),-t*.04]};
 case "mirage":return {alpha:Math.exp(-((y-.72)**2)/.015),offset:[.016*Math.sin(y*80+t*4),-.009*Math.cos(x*12+t)]};
 case "shimmer":return {alpha:clamp(1-y),offset:[.009*Math.sin(y*60+t*8),.005*Math.cos(x*45+t*6)]};
 case "funnel":return {alpha:Math.exp(-((Math.abs(x-.5-.03*Math.sin(t+y*6))-(.04+.24*y))**2)/.005)*clamp(.6+.4*n),offset:[0,-t*.02]};
 case "aurora":return {alpha:Math.exp(-((y-.3-.12*Math.sin(x*9+t*.4))**2)/.02)*(.6+.4*n),hue:145+35*Math.sin(x*7+t)};
 case "meteor":{const head=[fract(t*.2),.2+fract(t*.2)*.4],tail=[head[0]-.17,head[1]-.068];return {alpha:Math.exp(-(distanceSegment(x,y,head,tail)**2)/.0005),head}}
 case "ribbon":return {alpha:Math.exp(-((y-.5-.15*Math.sin(x*8+t*.7))**2)/.006),hue:180+45*Math.cos(x*8+t)};
 default:throw RangeError(k)}
}
