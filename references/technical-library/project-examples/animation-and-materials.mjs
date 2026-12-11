// SONOMOTION original reference algorithms: normalized visual models; not production runtime.
export const C=x=>Math.max(0,Math.min(1,x));
export const F=x=>x-Math.floor(x);
export const L=(a,b,u)=>a+(b-a)*u;
export const E=x=>{x=C(x);return x*x*(3-2*x)};
export const R=x=>F(Math.sin(x*127.1+311.7)*43758.5453);
const T=2*Math.PI;
export function noise2(x,y,seed=0){let i=Math.floor(x),j=Math.floor(y),u=E(F(x)),v=E(F(y));const n=(a,b)=>R(a*127+b*311+seed);return L(L(n(i,j),n(i+1,j),u),L(n(i,j+1),n(i+1,j+1),u),v)}

export function fbm(x,y,seed=0){let n=0,a=.5;for(let i=0;i<5;i++){n+=a*noise2(x,y,seed+i);a*=.5;x*=2;y*=2}return n/(1-1/32)}

export function boneWorld(bones){const out=[];for(let i=0;i<bones.length;i++){let b=bones[i],p=b.parent;if(!Number.isInteger(p)||p>=i||p< -1)throw Error("parent order");let a=p<0?b.angle:out[p].angle+b.angle,x=p<0?b.x??0:out[p].end[0],y=p<0?b.y??0:out[p].end[1];out.push({start:[x,y],end:[x+b.length*Math.cos(a),y+b.length*Math.sin(a)],angle:a})}return out}

export function twoBoneIK(x,y,a,b,bend=1){if(!(a>0&&b>0))throw Error("length");let r=Math.hypot(x,y),d=Math.min(a+b,Math.max(Math.abs(a-b),r)),c=Math.max(-1,Math.min(1,(d*d-a*a-b*b)/(2*a*b))),q=(bend<0?-1:1)*Math.acos(c),p=Math.atan2(y,x)-Math.atan2(b*Math.sin(q),a+b*Math.cos(q));return [p,q]}

export function blendAngles(a,b,u){u=C(u);return a.map((x,i)=>x+Math.atan2(Math.sin(b[i]-x),Math.cos(b[i]-x))*u)}

export function retargetAngles(source,sourceRest,targetRest,map){return targetRest.map((x,i)=>Number.isInteger(map[i])&&map[i]>=0&&map[i]<source.length?x+Math.atan2(Math.sin(source[map[i]]-sourceRest[map[i]]),Math.cos(source[map[i]]-sourceRest[map[i]])):x)}

export function skinPoint(p,transforms,weights){let x=0,y=0,w=0;for(let i=0;i<weights.length;i++){const m=transforms[i],q=Math.max(0,weights[i]);x+=(m[0]*p[0]+m[1]*p[1]+m[2])*q;y+=(m[3]*p[0]+m[4]*p[1]+m[5])*q;w+=q}return w?[x/w,y/w]:p.slice()}

export function procedural(k,x,y,t=0,seed=0){switch(k){case "noise":return fbm(x,y,seed);case "mesh":return [x,y,.2*fbm(x*4,y*4,seed)];case "terrain":return .6*fbm(x*3,y*3,seed)+.2*Math.sin(x*4)*Math.cos(y*4);case "plant":return treeBranches(4,.6,seed).map(([a,b])=>[a,[b[0]+.025*Math.sin(t+b[1]*4)*b[1]**2,b[1]]]);case "texture":return {color:[.3+.4*fbm(x*8,y*8,seed),.22+.3*noise2(x*8,y*8,seed),.13],height:.03*noise2(x*32,y*32,seed)};default:throw Error(k)}}

export function ember(k,x,y,t,seed=0){let n=fbm(x*8,y*8,seed),p=F(t*.45+R(seed)),heat=C(.5+.5*Math.sin(t*.8+x*6+y*3));switch(k){case "coal":return {heat:C(n*1.4-.3)*heat,glow:heat*n*n};case "veins":return {heat:Math.exp(-Math.abs(n-.5)*45)*heat};case "edge":return {edge:x-L(.05,.95,E(t/8))+.025*Math.sin(y*48),glow:Math.exp(-Math.abs(x-L(.05,.95,E(t/8))+.025*Math.sin(y*48))*80)};case "sparks":return [x+.05*Math.sin(p*7+seed),y-.6*p,1-p];case "ash":return [x+.09*Math.sin(p*8+seed),y+.65*p*p,1-p];case "shimmer":return [x+.008*heat*Math.sin(y*60+t*6),y+.004*heat*Math.cos(x*47-t*4)];default:throw Error(k)}}

export function dust(k,t,u,seed=0){let p=F(t*.4+R(seed)),a=u*T;switch(k){case "beam":return {x:F(u+.025*t),y:.5+.32*Math.sin(a+t*.45),alpha:.2+.2*Math.sin(a+t*.7)};case "foot":return {x:.5+.18*p*Math.cos(a),y:.85-.2*p*(1-p),alpha:(1-p)**2};case "road":return {x:.2+.65*p,y:.8+.06*Math.sin(a)*p-.12*p,alpha:(1-p)*.6};case "vortex":return {x:.5+(.09+.16*p)*Math.cos(a+t*4),y:.85-.65*p,alpha:1-p};case "drift":return {x:F(u+t*.19),y:.85-.045*Math.abs(Math.sin(a+t*3)),alpha:.4};case "deposit":return {x:u,y:.95,alpha:C((t-R(seed)*4)/4)};default:throw Error(k)}}

export function ice(k,x,y,t,seed=0){const n=fbm(x*15,y*15,seed),a=Math.atan2(y-.5,x-.5),r=Math.hypot(x-.5,y-.5),p=C(t/5);switch(k){case "frost":return {alpha:C((p-r)*8)*Math.exp(-Math.abs(Math.sin(a*3+r*18+n))*15)};case "crystal":return [ .5+p*r*Math.cos(a),.5+p*r*Math.sin(a),p];case "crack":return {alpha:Math.exp(-Math.abs(Math.sin(a*5+r*8+n*.6))*25)*C(p*2-r)};case "chips":{let q=F(t*.7+R(seed));return [x+.2*q*Math.cos(a),y+.15*q*q-.22*q,1-q]}case "melt":return {alpha:E((n-p)*8),edge:Math.exp(-Math.abs(n-p)*30)};case "drip":{let q=F(t*.5+R(seed));return [x,y+q*q*.7,1-q]}default:throw Error(k)}}

export function glowSample(k,x,y,t,mask=0,edge=0){let r=Math.hypot(x-.5,y-.3),beam=Math.exp(-Math.pow((x-.45-y*.13)*12,2))*Math.exp(-y*.7);switch(k){case "sun":return C(beam*(.6+.4*Math.sin(y*5+t*.2)));case "blinds":return beam*(Math.sin((x-y*.2)*75)>.2?1:0);case "halo":return Math.exp(-r*r*28);case "rim":return C(edge)*C(mask);case "diffuse":return Math.exp(-r*r*5)*.35;case "outline":return C(edge)*(.65+.35*Math.sin(t*3));default:throw Error(k)}}

export function treeBranches(depth=4,len=.6,seed=0){depth=Math.max(0,Math.min(8,Math.floor(depth)));let out=[];function grow(x,y,a,l,d,s){if(!d)return;let end=[x+l*Math.cos(a),y+l*Math.sin(a)];out.push([[x,y],end]);for(const sign of [-1,1])grow(end[0],end[1],a+sign*(.35+.22*R(s)),l*.67,d-1,s*2+sign+3)}grow(0,0,Math.PI/2,len,depth,seed);return out}

export function lorenz(p,dt=.005){const [x,y,z]=p;return [x+dt*10*(y-x),y+dt*(x*(28-z)-y),z+dt*(x*y-8/3*z)]}

export function spiro(t,R0=.6,r=.23,d=.36){return [(R0-r)*Math.cos(t)+d*Math.cos((R0-r)/r*t),(R0-r)*Math.sin(t)-d*Math.sin((R0-r)/r*t)]}

export function reactionStep(a,b,w,h){if(w<3||h<3||a.length!==w*h||b.length!==w*h)throw Error("grid");let x=new Float64Array(a.length),y=new Float64Array(b.length);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=j*w+i,neighbors=[j*w+(i+w-1)%w,j*w+(i+1)%w,((j+h-1)%h)*w+i,((j+1)%h)*w+i],lap=q=>neighbors.reduce((s,n)=>s+q[n],0)-4*q[k],ab=a[k]*b[k]*b[k];x[k]=C(a[k]+.2*(lap(a)-ab+.055*(1-a[k])));y[k]=C(b[k]+.2*(.5*lap(b)+ab-(.055+.062)*b[k]))}return [x,y]}

export function mathematical(k,x,y,t){const a=Math.atan2(y,x),r=Math.hypot(x,y);switch(k){case "moire":return .5+.25*(Math.cos(x*50)+Math.cos((x*.98+y*.19)*50));case "kaleido":return .5+.5*Math.cos(Math.abs(F(a/T*6)-.5)*T*2+r*20);case "contour":return Math.exp(-Math.abs(Math.sin(fbm(x*3,y*3)*Math.PI*12))*20);default:throw Error(k)}}

export function pose(k,t){const p=E(t),s=Math.sin(t*T),b={pelvis:[0,0],torso:0,hip:[0,0],knee:[0,0],ankle:[0,0],shoulder:[0,0],elbow:[0,0]};switch(k){case "breath":b.torso=.025*s;b.shoulder=[.02*s,.02*s];break;case "weight":b.pelvis=[.06*s,0];b.hip=[.09*s,-.09*s];break;case "sit":case "stand":{let q=k==="sit"?p:1-p;b.pelvis=[-.16*q,.28*q];b.torso=.35*q;b.hip=[-1.3*q,-1.3*q];b.knee=[1.55*q,1.55*q];b.ankle=[-.25*q,-.25*q];break}case "swing":b.pelvis=[-.16,.28];b.hip=[-1.3,-1.3];b.knee=[1.55+.2*s,1.55-.2*s];break;case "rail":b.torso=.3;b.shoulder=[-.8,-.8];b.elbow=[1,1];b.pelvis=[.08,0];break;case "balance":b.torso=.1*s;b.shoulder=[1.2,-1.2];b.hip=[.12*s,-.12*s];break;default:throw Error(k)}return b}

export function flexible(k,t,u,turn=0){u=C(u);let p=t*3-u*4;switch(k){case "hair":return [u*u*(.13*Math.sin(p)+turn*.1*Math.sin(Math.PI*u)),u];case "beard":return [.035*u*u*Math.sin(p),u];case "fur":return [.045*u*Math.sin(p+u*8),u];case "feather":return {angle:(u-.5)*1.4*E(turn),length:1-.4*u};case "sleeve":return [.035*Math.sin(u*45+t*2)*Math.sin(Math.PI*u),u];case "hem":return [.12*u*Math.sin(p),u+.04*Math.sin(p*2)];case "scarf":return [u,.19*u*Math.sin(p-t*2)+.08*u*u];default:throw Error(k)}}

export function softMaterial(k,x,y,seed=0){let n=fbm(x*18,y*18,seed),s=Math.sin(x*70+y*2),b={color:[.5,.4,.3],roughness:.7,height:0,sheen:0,subsurface:0};switch(k){case "skin":b.color=[.75+.1*n,.44+.08*n,.34+.05*n];b.subsurface=.45;b.roughness=.42+.2*n;b.height=.003*n;break;case "velvet":b.sheen=.85;b.roughness=.9;b.height=.003*n;break;case "wool":b.sheen=.5;b.height=.012*(.5+.5*s)*n;break;case "silk":b.roughness=.22;b.sheen=.6;b.anisotropy=.8;b.height=.002*s;break;case "fur":b.height=.03*n;b.sheen=.6;b.fiber=[.2*s,1];break;case "bark":b.color=[.22+.18*n,.12+.12*n,.06+.08*n];b.height=.08*Math.abs(Math.sin(x*35+n*4));break;case "moss":b.color=[.09+.1*n,.25+.32*n,.07];b.height=.025*n;break;case "soil":b.color=[.13+.15*n,.08+.1*n,.04+.06*n];b.roughness=.25+.4*n;b.height=.02*n;break;default:throw Error(k)}return b}

export function textMotion(k,i,n,t,{start=0,end=1,beat=0,stroke=[],syllables=[],glyph=[]}={}){if(n<=0)return null;const u=C(i/Math.max(1,n-1)),p=C((t-start)/Math.max(.001,end-start)),a=E((p-u*.8)*5);switch(k){case "draw":return {path:stroke.slice(0,Math.ceil(stroke.length*a)),alpha:a};case "syllable":return {alpha:E((p-(syllables[i]??u)*.8)*5)};case "karaoke":return {highlight:C((p-u)*n)};case "kinetic":return {x:.12*(1-a)*Math.cos(i*2),y:.2*(1-a),rotation:(1-a)*.4*Math.sin(i),alpha:a};case "shine":return {intensity:Math.exp(-Math.pow((u-p)*14,2))};case "extrude":return {front:glyph,back:glyph.map(q=>[q[0]+.02,q[1]+.03]),depth:.036};case "bounce":return {y:-.08*C(beat)*Math.abs(Math.sin(Math.PI*u+.5)),scale:1+.12*C(beat)};default:throw Error(k)}}

export function musicForm(k,left,right,history,t,beat=0){let n=left.length;if(!n)return [];let s=(arr,i)=>C(arr[i]??0),w=(arr,i)=>Math.max(-1,Math.min(1,arr[i]??0));switch(k){case "wave":return Array.from({length:n},(_,i)=>[i/Math.max(1,n-1),.5+.45*w(left,i)]);case "spectrogram":return [...history.slice(-31),left].map(row=>Array.from({length:n},(_,i)=>s(row,i)));case "ribbon":return Array.from({length:n},(_,i)=>[[i/n,.5-.25*s(left,i)],[i/n,.5+.25*s(left,i)]]);case "radial":return Array.from({length:n},(_,i)=>{let a=i*T/n,r=.2+.27*s(left,i);return [[.5+.2*Math.cos(a),.5+.2*Math.sin(a)],[.5+r*Math.cos(a),.5+r*Math.sin(a)]]});case "tunnel":return [...history.slice(-15),left].map((row,j)=>Array.from({length:n},(_,i)=>{let a=i*T/n,r=.1+.15*s(row,i);return [r*Math.cos(a),r*Math.sin(a),j/15]}));case "stereo":return Array.from({length:n},(_,i)=>[[i/n,.25+.2*w(left,i)],[i/n,.75+.2*w(right,i)]]);case "bass":return {radius:.12+.2*C(beat),alpha:C(beat)};case "grid":return Array.from({length:n},(_,i)=>({x:i/n,active:s(left,i)>=.4+.2*Math.sin(t*6-i*.2)}));case "relief":return [...history.slice(-15),left].map((row,j)=>Array.from({length:n},(_,i)=>[i/n,j/15,.2*s(row,i)]));default:throw Error(k)}}
