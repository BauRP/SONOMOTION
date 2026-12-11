// Original SONOMOTION references: normalized scene plans and analytical motion, not finished renderers, physical solvers or real motion capture.
const TAU=2*Math.PI;
function clamp(x,a=0,b=1){return Math.min(b,Math.max(a,x))}

function fract(x){return x-Math.floor(x)}

function rnd(x){return fract(Math.sin(x*127.1+311.7)*43758.5453)}

function ease(x){x=clamp(x);return x*x*(3-2*x)}

export function interior(kind,t,level=.5){
 const a=clamp(level);
 // Normalized floor plan: each box is [name,x,y,z,width,height,depth].
 const shell=[["floor",0,0,0,1,.025,1],["back",0,0,0,1,.75,.025],["left",0,0,0,.025,.75,1],["ceiling",0,.75,0,1,.025,1]];
 const configurations={
 studio:[["desk",.18,0,.15,.64,.34,.25],["monitorL",.21,.34,.18,.13,.17,.12],["monitorR",.66,.34,.18,.13,.17,.12],["rack",.03,0,.2,.13,.52,.22],["absorber",.23,.47,.025,.55,.23,.025]],
 window:[["window",.28,.25,.026,.48,.42,.025],["sill",.25,.23,.03,.54,.04,.12],["bed",.06,0,.47,.37,.2,.47],["chair",.65,0,.52,.17,.33,.18]],
 office:[["window",.08,.22,.026,.84,.45,.025],["desk",.18,0,.28,.58,.32,.24],["screen",.4,.32,.31,.2,.17,.035],["cabinet",.79,0,.16,.15,.5,.2]],
 club:[["stage",.08,0,.07,.84,.13,.38],["dj",.36,.13,.16,.28,.22,.12],["speakerL",.08,.13,.14,.16,.4,.16],["speakerR",.76,.13,.14,.16,.4,.16],["truss",.05,.65,.13,.9,.06,.07]],
 workshop:[["bench",.08,0,.1,.72,.33,.26],["pegboard",.1,.36,.03,.7,.33,.025],["vise",.65,.33,.22,.13,.11,.12],["shelves",.81,0,.05,.16,.6,.27]],
 corridor:[["pipeL",.06,.54,.04,.08,.06,.92],["pipeR",.86,.54,.04,.08,.06,.92],["vent",.35,.42,.026,.3,.25,.03],["door",.36,0,.027,.28,.42,.03]],
 machine:[["turbine",.16,0,.2,.36,.48,.42],["motor",.55,0,.27,.28,.33,.25],["control",.82,0,.11,.15,.48,.2],["duct",.14,.6,.08,.66,.12,.22]],
 car:[["dash",.03,.15,.1,.94,.18,.25],["windshield",.06,.35,.06,.88,.32,.03],["wheel",.2,.23,.34,.23,.23,.035],["seatL",.12,0,.57,.32,.32,.33],["seatR",.56,0,.57,.32,.32,.33]]
 };
 const objects=configurations[kind];if(!objects)throw RangeError(kind);
 const boxes=[...shell,...objects].map(([name,...bounds])=>({name,bounds}));
 const animated=kind==="club"?[{name:"truss",angle:.45*Math.sin(t*1.4),intensity:.3+.7*a}]:kind==="machine"?[{name:"turbine",angle:t*TAU*(.5+a),intensity:.2+.6*a}]:kind==="car"?[{name:"wheel",angle:.1*Math.sin(t*.8),intensity:.2+.6*a}]:[{name:"light",angle:0,intensity:.25+.15*a}];
 return {boxes,animated,camera:[.5,.48,.96],target:[.5,.32,.18]};
}

export function landscape(kind,t,x=.5,seed=1){
 x=clamp(x);const wave=(f,p=0)=>Math.sin(TAU*(x*f+t*p)),n=rnd(seed+Math.floor(x*70));
 const high=.26+.12*wave(1.3)+.06*wave(3.1);
 switch(kind){
 case "lake":return {terrain:high,water:.65+.006*wave(9,.35),reflection:1,objects:[],motion:wave(7,.4)};
 case "meadow":return {terrain:.61+.06*wave(2),water:null,reflection:0,objects:[{type:"grass",x,y:.61+.06*wave(2),height:.05+.07*n,bend:.14*wave(3,.3)}],motion:wave(2,.3)};
 case "snowForest":return {terrain:.68+.045*wave(2),water:null,reflection:0,objects:[{type:"pine",x,y:.68+.045*wave(2),height:.18+.15*n,bend:.015*wave(3,.2)},{type:"snow",x:fract(x+t*.012),y:fract(n+t*.07),height:.004,bend:0}],motion:wave(3,.2)};
 case "tropical":return {terrain:.69+.035*wave(2),water:.63+.009*wave(8,.5),reflection:.65,objects:[{type:"palm",x,y:.69+.035*wave(2),height:.24+.12*n,bend:.08*wave(3,.2)}],motion:wave(8,.5)};
 case "dunes":return {terrain:.62+.12*wave(1.4,.013)+.04*wave(3,.01),water:null,reflection:0,objects:[],motion:.02*wave(3,.05)};
 case "cliffs":return {terrain:.43+.09*wave(2)+.02*Math.floor(n*4),water:.78+.013*wave(7,.6),reflection:.4,objects:[{type:"rock",x,y:.43+.09*wave(2),height:.06+.09*n,bend:0}],motion:wave(7,.6)};
 case "pier":return {terrain:.87,water:.61+.006*wave(10,.4),reflection:.8,objects:[{type:"plank",x,y:.57,height:.025,bend:0},{type:"post",x,y:.73,height:.32,bend:0}],motion:wave(10,.4)};
 default:throw RangeError(kind)
 }
}

export function cold(kind,x,y,t,seed=1){
 const a=clamp(t),r=Math.hypot(x-.5,y-.5),theta=Math.atan2(y-.5,x-.5),n=rnd(seed+Math.floor(x*91)+113*Math.floor(y*91)),branch=clamp(1-Math.abs(Math.sin(3*theta+8*r))/.18),front=clamp((a-r)*14);
 let mask=0,offset=[0,0],roughness=.3;
 switch(kind){
 case "ice":mask=clamp((a-y+.06*n)*12);roughness=.12;break;
 case "frost":mask=branch*front*(.6+.4*n);roughness=.7;break;
 case "rime":mask=front*clamp((n-.45)*3);roughness=.9;break;
 case "icicle":mask=clamp(1-Math.abs(x-.5)/(.06*(1-y)+.002))*clamp((a-y)*20);roughness=.18;break;
 case "hail":{const p=fract(t*.8+n),drop=p<.75?p/.75:1-.23*Math.sin((p-.75)*4*Math.PI);mask=clamp(1-r/.12);offset=[.04*Math.sin(p*5),.8*drop];break}
 case "glaze":mask=clamp((a-y)*8)*(.8+.2*n);roughness=.06;break;
 case "pattern":mask=front*branch;roughness=.45;break;
 case "needle":mask=front*clamp(1-Math.abs(Math.sin(theta*12))/.12);roughness=.2;break;
 case "floe":mask=clamp(1-r/(.29+.05*Math.cos(5*theta)));offset=[.1*Math.sin(t*.5),.04*Math.cos(t*.4)];break;
 case "chips":mask=clamp((n-.6)*4)*(1-a*.3);offset=[(x-.5)*a*.25,y*a*.15];break;
 case "slush":mask=clamp((n+.25*Math.sin(y*25+t*2)-.4)*2);roughness=.55;offset=[.025*Math.sin(t+y*7),.03*a];break;
 case "avalanche":{const q=clamp((a*1.2-y+.12*Math.sin(x*11))*10);mask=q*(.6+.4*n);offset=[.12*a*Math.sin(x*3),.45*a*a];roughness=.85;break}
 default:throw RangeError(kind)
 }
 return {mask:clamp(mask),offset,roughness};
}

export function fracture(kind,x,y,t,seed=1){
 const q=ease(t),r=Math.hypot(x-.5,y-.5),theta=Math.atan2(y-.5,x-.5),n=rnd(seed+Math.floor(x*41)+79*Math.floor(y*41)),f=Math.sin(x*19+3*Math.sin(y*11)),crack=clamp(1-Math.abs(f)/.13),side=f<0?-1:1;
 let mask=1,offset=[0,0,0],angle=0;
 switch(kind){
 case "crack":mask=1-q*crack;break;
 case "fault":offset=[side*.045*q,side*.08*q,0];mask=1-crack*q;break;
 case "chip":mask=1-q*clamp((r-.24)*8)*clamp((n-.35)*3);offset=[(x-.5)*q*.12,(y-.5)*q*.12,.04*q];break;
 case "shard":offset=[q*(x-.5)*.7,q*(y-.5)*.7+.2*q*q,.3*q*n];angle=q*(n-.5)*TAU;break;
 case "fragment":offset=[q*(n-.5)*.35,.3*q*q,.18*q*n];angle=q*(n-.5)*3;break;
 case "collapse":offset=[q*.08*(n-.5),.55*q*q,0];angle=q*(n-.5);break;
 case "dent":offset=[0,0,-q*.18*Math.exp(-r*r*24)];break;
 case "tear":{const seam=clamp(1-Math.abs(x-.5-.04*Math.sin(y*25))/.035);mask=1-q*seam;offset=[Math.sign(x-.5)*q*.15*y,0,0];break}
 case "layers":offset=[0,-.12*q*Math.sin(y*22),q*.12*(1+Math.sin(y*22))];break;
 case "crumble":mask=1-q*clamp((n-.25)*2);offset=[q*(n-.5)*.12,.22*q*q,0];break;
 case "shed":mask=1-q*clamp((y+.2*n-.65)*3);offset=[.08*q*(n-.5),.32*q*q,0];break;
 default:throw RangeError(kind)
 }
 return {mask:clamp(mask),offset,angle,crack};
}

export function plant(kind,t,u=.5,id=0,wind=.5){
 u=clamp(u);const w=clamp(wind),p=t*1.3+id*.63;
 const cfg={grass:[.22,.09,1.8],reed:[.62,.13,1],wheat:[.48,.12,1.4],fern:[.38,.07,1],branch:[.5,.04,.6],crown:[.55,.06,.6],leaf:[.18,.06,2],petal:[.12,.04,1.8],bud:[.15,.025,1],vine:[.7,.12,1],ivy:[.56,.07,1.2],tendril:[.32,.09,1.4],root:[.62,.03,.2],algae:[.45,.16,.8]}[kind];
 if(!cfg)throw RangeError(kind);const [len,bend,freq]=cfg,a=bend*w*u*u*Math.sin(p*freq-3*u),y=len*u;
 let x=a,z=.4*a,yy=y;
 if(kind==="vine"||kind==="tendril"){x+=.07*u*Math.sin(u*TAU*(kind==="tendril"?3:1));z+=.07*u*Math.cos(u*TAU*2)}
 if(kind==="root"){yy=-y;x+=.13*u*Math.sin(u*4+id)}
 if(kind==="leaf"||kind==="petal"||kind==="bud"){x+=.06*Math.sin(Math.PI*u)*Math.cos(id);z+=.035*Math.sin(Math.PI*u)}
 const branches=kind==="fern"?Array.from({length:8},(_,i)=>{const v=(i+1)/9;return {at:v,length:.12*(1-v),angle:(i%2?1:-1)*.9}}):kind==="wheat"?Array.from({length:9},(_,i)=>({at:.55+i*.05,length:.035*(1-i/12),angle:(i%2?1:-1)*.6})):kind==="branch"||kind==="crown"||kind==="root"?Array.from({length:3},(_,i)=>({at:.3+i*.24,length:len*(.45-i*.1),angle:(i%2?1:-1)*.7})):kind==="ivy"?Array.from({length:6},(_,i)=>({at:(i+1)/7,length:.07,angle:(i%2?1:-1)*1.1})): [];
 return {point:[x,yy,z],width:kind==="grass"?.008:kind==="leaf"||kind==="petal"?.06*(Math.sin(Math.PI*u)):.022*(1-.8*u),branches};
}

export function organic(kind,t,id=0,u=.5){
 u=clamp(u);const p=t*.8+id*.67,n=rnd(id+1),a=TAU*u,r=.1+.03*Math.sin(a*5+p);
 switch(kind){
 case "coral":return {point:[.15*u*Math.cos(p*.2+id),.5*u,.15*u*Math.sin(p*.2+id)],branches:[.3,.55,.8].map(v=>({at:v,length:.18*(1-v),angle:(id%2?1:-1)*.8})),radius:.03*(1-u)};
 case "mycelium":return {point:[.4*u*Math.cos(id+.4*Math.sin(u*9)),.4*u*Math.sin(id+.4*Math.sin(u*9)),0],branches:[.3,.6,.85].map(v=>({at:v,length:.13*(1-v),angle:1.2})),radius:.008};
 case "spore":case "pollen":case "seed":case "fluff":{const speed={spore:.035,pollen:.07,seed:.13,fluff:.045}[kind];return {point:[fract(n+t*.04)+.03*Math.sin(p),fract(rnd(id+2)+t*speed),.08*Math.cos(p)],radius:{spore:.004,pollen:.008,seed:.019,fluff:.025}[kind],angle:p*(kind==="seed"?3:1)}}
 case "cell":case "membrane":return {point:[r*Math.cos(a),r*Math.sin(a),.01*Math.sin(a*3+p)],radius:r,thickness:kind==="membrane"?.006:.02};
 case "colony":return {point:[.36*Math.sqrt(u)*Math.cos(id*2.39996),.36*Math.sqrt(u)*Math.sin(id*2.39996),.02*Math.sin(p)],radius:.02+.014*n};
 case "tentacle":return {point:[.14*u*u*Math.sin(p-u*6),.52*u,.08*u*u*Math.cos(p-u*4)],radius:.045*(1-u)+.004};
 default:throw RangeError(kind)
 }
}

export function fauna(kind,t,id=0,position=[0,0],velocity=[.2,0],neighbors=[]){
 const p=t*TAU+id*.81;
 if(["flock","school","swarm"].includes(kind)){
  let ax=0,ay=0,cx=0,cy=0,sx=0,sy=0,count=0;
  for(const b of neighbors.slice(0,64)){const dx=b.position[0]-position[0],dy=b.position[1]-position[1],d=Math.hypot(dx,dy);if(d<=1e-8||d>.8)continue;ax+=b.velocity[0]-velocity[0];ay+=b.velocity[1]-velocity[1];cx+=dx;cy+=dy;if(d<.16){sx-=dx/(d*d+.01);sy-=dy/(d*d+.01)}count++}
  const k=kind==="school"?.24:kind==="flock"?.17:.1,vx=velocity[0]+(count?k*ax/count+.12*cx/count:0)+.035*sx,vy=velocity[1]+(count?k*ay/count+.12*cy/count:0)+.035*sy;
  const limit=kind==="swarm"?.45:.65,m=Math.max(1,Math.hypot(vx,vy)/limit);
  return {velocity:[vx/m,vy/m],articulation:kind==="flock"?.8*Math.sin(p*2):kind==="school"?.35*Math.sin(p*2):.9*Math.sin(p*5)}
 }
 const insect={butterfly:[4,.9,.08],dragonfly:[12,.42,.035],moth:[5,.62,.06],firefly:[7,.35,.025]}[kind];
 if(insect){const [f,a,b]=insect;return {offset:[b*Math.sin(p*.7),b*Math.cos(p*.9)],wings:[a*Math.sin(p*f),-a*Math.sin(p*f)],alpha:kind==="firefly"?Math.max(0,Math.sin(p*.27))**4:1}}
 if(kind==="jellyfish")return {bell:1+.12*Math.sin(p*.6),tentacles:Array.from({length:8},(_,i)=>.15*Math.sin(p-i*.5)),offset:[.03*Math.sin(p*.3),.05*Math.cos(p*.6)]};
 if(kind==="ray")return {wings:Array.from({length:12},(_,i)=>.12*Math.sin(p-i*.4)),tail:.24*Math.sin(p-.5)};
 if(kind==="snake")return {spine:Array.from({length:24},(_,i)=>[i/23,.09*Math.sin(p-i*.32)])};
 throw RangeError(kind)
}

export function character(kind,t,drive=.5,id=0){
 const a=clamp(drive),p=t*TAU+id*.62,u=fract(t+id*.1),q=Math.sin(p),root=[0,0,0],feet=[[-.12,0,0],[.12,0,0]];
 switch(kind){
 case "breath":return {chest:1+.022*Math.sin(p*.23),shoulder:.009*Math.sin(p*.23)};
 case "blink":{const k=fract(t*.27+id*.13);return {open:1-Math.exp(-((k-.5)**2)/.00017)}}
 case "gaze":return {eyes:[.25*Math.sin(p*.37),.12*Math.sin(p*.24)],head:.1*Math.sin(p*.19)};
 case "face":return {brows:[.13*q,-.07*q],smile:.16*(.5+.5*q),cheeks:.1*a};
 case "speech":return {jaw:.08+.28*a,mouthWidth:.6+.22*Math.cos(p*2),lipRound:.5+.4*Math.sin(p*2)};
 case "sing":return {jaw:.12+.35*a,mouthWidth:.65+.15*q,neck:.04*q};
 case "gesture":return {shoulders:[.3*q,-.3*q],elbows:[.5+.4*a,.4-.2*q],wrists:[.2*Math.sin(p-.8),.1*q]};
 case "walk":case "run":{const freq=kind==="run"?2.3:1.1,stance=kind==="run"?.4:.62,stride=kind==="run"?.8:.48,lift=kind==="run"?.22:.09;const contacts=[];for(let i=0;i<2;i++){const v=fract(t*freq+i*.5),s=v>=stance,f=s?(v-stance)/(1-stance):v/stance;feet[i][1]=s?lift*Math.sin(Math.PI*f):0;feet[i][2]=stride*(s?ease(f)-.5:.5-f);contacts.push(!s)}return {feet,contacts,root:[0,.018*Math.cos(p*2),t*freq*stride],arms:[-.4*q,.4*q]}}
 case "jump":{const h=.8*u*(1-u);return {root:[0,h,0],feet,contact:h===0,knees:.4*Math.sin(Math.PI*u)}}
 case "turn":return {root,yaw:TAU*ease(u),feet};
 case "weight":return {root:[.1*q,0,0],feet,load:[.5+.5*q,.5-.5*q]};
 case "sway":return {root:[.08*q,0,0],torso:.12*q};
 case "dance":return {root:[.1*q,.04*(1+Math.cos(2*p))*a,0],feet:[[ -.12,.07*Math.max(0,q),.1*q],[.12,.07*Math.max(0,-q),-.1*q]],arms:[.5*q,-.5*q],torso:.17*q};
 default:throw RangeError(kind)
 }
}

export function space(kind,t,id=0,u=.5){
 u=clamp(u);const n=rnd(id+1),p=t*.3+n*TAU,phi=u*TAU;
 switch(kind){
 case "star":return {point:[rnd(id+9),rnd(id+19),rnd(id+29)],alpha:.45+.55*Math.sin(p*4)**2,radius:.001+.003*n};
 case "constellation":return {points:Array.from({length:6},(_,i)=>[rnd(id*9+i),rnd(id*9+i+37)]),edges:[[0,1],[1,2],[2,3],[3,4],[2,5]],alpha:.7};
 case "comet":{const x=.5+.35*Math.cos(p),y=.5+.21*Math.sin(p);return {point:[x,y],tail:Array.from({length:16},(_,i)=>[x+.035*i*Math.sin(p),y-.021*i*Math.cos(p)]),alpha:1}}
 case "asteroid":return {point:[.5+(.17+.25*n)*Math.cos(p),.5+(.12+.2*n)*Math.sin(p)],angle:t*(.3+n),radius:.008+.025*n};
 case "meteor":{const q=fract(t*.7+n);return {point:[n+q*.26,q*.7],tail:[n+(q-.12)*.26,(q-.12)*.7],alpha:Math.sin(Math.PI*q)}}
 case "ring":{const r=.28+.17*n;return {point:[r*Math.cos(phi+p),r*.3*Math.sin(phi+p)],alpha:.45+.45*n}}
 case "nebula":{const r=.42*Math.sqrt(u),a=id*2.39996+.07*t;return {point:[.5+r*Math.cos(a),.5+r*Math.sin(a)],alpha:.3*(1-u),radius:.04+.09*n}}
 case "galaxy":{const r=.42*u,a=id%3*TAU/3+u*7+t*.09/(.2+u);return {point:[.5+r*Math.cos(a),.5+r*.6*Math.sin(a)],alpha:.9-.5*u}}
 case "pulsar":return {beam:[Math.cos(t*2),Math.sin(t*2)],alpha:Math.max(0,Math.cos(t*2))**12};
 case "prominence":return {point:[.34*Math.cos(phi),.34*Math.sin(phi)+.2*Math.sin(Math.PI*u)*Math.sin(p)],alpha:.6+.4*Math.sin(p)**2};
 case "solarWind":{const r=.2+fract(t*.2+n)*.6;return {point:[r*Math.cos(id*2.39996),r*Math.sin(id*2.39996)],alpha:clamp(1-r)}}
 case "disk":{const r=.1+.36*u,a=id*2.39996+t*.15/Math.pow(r,1.5);return {point:[r*Math.cos(a),r*.26*Math.sin(a)],alpha:1-u*.7,heat:clamp(.1/r)}}
 default:throw RangeError(kind)
 }
}
