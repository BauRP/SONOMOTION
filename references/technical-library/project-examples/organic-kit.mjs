// Stylized independent contours and anchored chains; not a biological simulation.
export const organicModes=Object.freeze(['coral','mycelium','spore','pollen','seed','fluff','cell','membrane','colony','tentacle']);
const valid=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const noise=(i,seed)=>{let h=Math.imul(i+1,1597334677)^Math.imul(seed,3812015801);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>13))>>>0)/4294967295;};
export function organicGeometry(mode,{root=[0,0],size=1,time=0,wind=0,seed=0}={}){
 if(!organicModes.includes(mode)||!Array.isArray(root)||root.length!==2||!Array.from(root).every(v=>valid(v,-100,100))||!valid(size,.001,100)||!valid(time,-1e6,1e6)||!valid(wind,-1,1)||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6)throw RangeError('organic');
 const paths=[],bodies=[],phase=time*1.3;
 const chain=(id,start,len,count,angle,bend)=>{const points=[start.slice()];for(let i=0;i<count;i++){const a=angle+bend*Math.sin(phase-i*.35)+wind*.2*i/count,[x,y]=points.at(-1);points.push([x+Math.sin(a)*len/count,y-Math.cos(a)*len/count]);}paths.push({id,points});return points;};
 const body=(id,center,r,count,shape)=>{const points=[];for(let i=0;i<count;i++){const a=2*Math.PI*i/count,rr=r*shape(a,i);points.push([center[0]+Math.cos(a)*rr,center[1]+Math.sin(a)*rr]);}bodies.push({id,center:center.slice(),points});};
 if(mode==='coral'||mode==='mycelium'){const trunk=chain('trunk',root,size,10,mode==='mycelium'?Math.PI/2:0,.08);for(let i=2;i<10;i+=2)for(const side of [-1,1])chain('branch'+i+':'+side,trunk[i],size*(.4-i*.02),5,side*(mode==='mycelium'?.8:1.0),.12);}
 if(mode==='tentacle')chain('tentacle',root,size,24,0,.65);
 if(['spore','pollen','seed','fluff'].includes(mode)){for(let i=0;i<12;i++){const a=noise(i,seed)*Math.PI*2,d=size*(.2+.65*noise(i+20,seed)),center=[root[0]+Math.cos(a)*d+wind*size*.25*Math.sin(phase+i),root[1]+Math.sin(a)*d-size*.1*Math.sin(phase+i)];body('particle'+i,center,size*.045,mode==='pollen'?20:12,(a,j)=>mode==='pollen'?(j%2?1:.6):mode==='seed'?.65+.35*Math.abs(Math.cos(a)):1);if(mode==='fluff')for(let j=0;j<6;j++)chain('fiber'+i+':'+j,center,size*.07,2,j*Math.PI/3,.1);}}
 if(mode==='cell'||mode==='membrane'||mode==='colony'){const count=mode==='colony'?7:1;for(let i=0;i<count;i++){const a=i*Math.PI/3,d=i===0?0:size*.4,center=[root[0]+Math.cos(a)*d,root[1]+Math.sin(a)*d],radius=size*(mode==='colony'?.18:.42);body('cell'+i,center,radius,32,a=>1+.09*Math.sin(3*a+phase+i));if(mode==='cell'||mode==='colony')body('nucleus'+i,center,radius*.35,20,()=>1);}}
 return {paths,bodies};
}
