// Original geometry for animal movement, supplied flock/school states; no mocap.
export const faunaModes=Object.freeze({F44:Object.freeze(['quadruped','tail','flap','glide','flock','fish','butterfly','firefly']),F75:Object.freeze(['flock','school','swarm','butterfly','dragonfly','moth','firefly','jellyfish','ray','snake'])});
const modes=new Set(Object.values(faunaModes).flat()),TAU=2*Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const point=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>Number.isFinite(v)&&Math.abs(v)<=100);
export function faunaRig(mode,t,{position=[0,0],velocity=[0,0],neighbors=[],id=0,activity=.5,step=1/60}={}){
 if(!modes.has(mode)||!Number.isFinite(t)||t<0||t>1e6||!point(position)||!point(velocity)||!Number.isSafeInteger(id)||Math.abs(id)>1e6||!Number.isFinite(activity)||activity<0||activity>1||!Number.isFinite(step)||step<0||step>.25||!Array.isArray(neighbors)||neighbors.length>128||!Array.from(neighbors).every(n=>n&&point(n.position)&&point(n.velocity)))throw RangeError('fauna input');
 const p=t*TAU+id*.71,vertices=[],edges=[],parts=[],add=(x,y)=>{vertices.push([x+position[0],y+position[1]]);return vertices.length-1;};
 const line=(name,points)=>{const start=vertices.length;points.forEach(([x,y])=>add(x,y));for(let i=1;i<points.length;i++)edges.push([start+i-1,start+i]);parts.push({id:name,start,count:points.length});};
 let next=position.slice(),v=velocity.slice(),alpha=1;
 if(['flock','school','fish','swarm'].includes(mode)){let cx=0,cy=0,ax=0,ay=0,sx=0,sy=0,n=0;for(const other of neighbors){const dx=other.position[0]-position[0],dy=other.position[1]-position[1],r=Math.hypot(dx,dy);if(r<=1e-9||r>2)continue;n++;cx+=dx;cy+=dy;ax+=other.velocity[0]-v[0];ay+=other.velocity[1]-v[1];if(r<.35){sx-=dx/(r*r+.02);sy-=dy/(r*r+.02);}}
 if(n&&step>0){v[0]+=step*(.8*cx/n+.9*ax/n+.25*sx);v[1]+=step*(.8*cy/n+.9*ay/n+.25*sy);}const speed=Math.hypot(...v);if(step>0&&speed>2)v=v.map(x=>x*2/speed);next=position.map((x,i)=>x+step*v[i]);}
 if(mode==='quadruped'){line('spine',[[-.3,0],[.3,0]]);for(let i=0;i<4;i++){const phase=p+(i===0||i===3?0:Math.PI),x=i<2?-.25:.25,side=i%2?1:-1,k=.45*activity*Math.sin(phase),a=.14*Math.sin(k),b=.14*Math.cos(k);line('leg-'+i,[[x,side*.035],[x+a,b+side*.035],[x+a+.14*Math.sin(-k*.6),b+.14*Math.cos(-k*.6)+side*.035]]);}}
 else if(['tail','snake','fish','school'].includes(mode)){const points=[[0,0]];let x=0,y=0;for(let i=0;i<12;i++){const a=.7*activity*Math.sin(p-i*.44)*(i+1)/12;x+=.045*Math.cos(a);y+=.045*Math.sin(a);points.push([x,y]);}line('body',points);}
 else if(mode==='jellyfish'){line('bell',Array.from({length:33},(_,i)=>{const a=Math.PI*i/32;return [.2*Math.cos(a),-.12*(1+.15*activity*Math.sin(p))*Math.sin(a)]}));for(let i=0;i<8;i++){const x=(i-3.5)*.045;line('tentacle-'+i,Array.from({length:13},(_,j)=>[x+.045*activity*j/12*Math.sin(p-j*.45+i),j*.027]));}}
 else{const pairs=mode==='dragonfly'?2:1,span=mode==='ray'?.42:mode==='butterfly'?.20:.30,frequency=mode==='dragonfly'?5:mode==='moth'?3:mode==='butterfly'?2:1;for(let k=0;k<pairs;k++)for(const side of [-1,1]){const angle=mode==='glide'?.08:.75*activity*Math.sin(p*frequency+k*.6),x=k*.09;line('wing-'+k+'-'+side,[[x,0],[x+side*span*.5*Math.cos(angle),span*.5*Math.sin(angle)],[x+side*span*Math.cos(angle),span*Math.sin(angle)],[x+side*span*.35,.1],[x,0]]);}line('body',[[0,-.12],[0,.14]]);}
 if(mode==='firefly')alpha=Math.max(0,Math.sin(p*.7))**4;
 return {vertices,edges,parts,position:next,velocity:v,alpha};
}
