import * as api from './world-and-character-motion.mjs';
function testReferences(api,defs){
 let count=0;const check=(b,m)=>{count++;if(!b)throw Error(m)};
 const finite=v=>v===null||typeof v==="string"||typeof v==="boolean"||(typeof v==="number"?Number.isFinite(v):Array.isArray(v)?v.every(finite):v&&Object.values(v).every(finite));
 const args={interior:i=>[i/13,(i%5)/4],landscape:i=>[i/13,(i%9)/8,i],cold:i=>[(i%9)/8,(i%7)/6,i/13,i],fracture:i=>[(i%9)/8,(i%7)/6,i/13,i],plant:i=>[i/13,(i%9)/8,i,(i%5)/4],organic:i=>[i/13,i,(i%9)/8],fauna:i=>[i/13,i,[0,0],[.2,.1],[{position:[.1,.1],velocity:[-.1,.2]}]],character:i=>[i/13,(i%5)/4,i],space:i=>[i/13,i,(i%9)/8]};
 for(const [id,name,keys] of defs)for(const k of keys.split(" "))for(let i=0;i<36;i++){
 const a=args[name](i),v=api[name](k,...a);check(finite(v),id+" "+k+" finite");check(JSON.stringify(v)===JSON.stringify(api[name](k,...a)),k+" deterministic");
 if(name==="interior"){check(v.boxes.length>=8,k+" layout");check(v.boxes.every(b=>b.bounds.length===6&&b.bounds.slice(3).every(x=>x>0)),k+" boxes")}
 if(name==="cold"||name==="fracture")check(v.mask>=0&&v.mask<=1,k+" mask");
 if(name==="plant")check(v.width>=0,k+" width");
 if(typeof v.alpha==="number")check(v.alpha>=0&&v.alpha<=1,k+" alpha");
 if(name==="fauna"&&v.velocity)check(Math.hypot(...v.velocity)<=.65000000001,k+" bounded");
 if(name==="character"&&v.contacts)check(v.contacts.every((c,j)=>!c||v.feet[j][1]===0),k+" foot contact");
 }
 check(api.character("weight",.3).load.reduce((a,b)=>a+b,0)===1,"weight");
 check(api.plant("grass",3,0,5,1).point.every(x=>x===0),"grass root");
 check(api.fracture("dent",.5,.5,1).offset[2]<0,"dent depth");
 check(api.cold("ice",.5,.5,1).mask>=api.cold("ice",.5,.5,0).mask,"freeze growth");
 check(api.fauna("flock",0,0,[0,0],[0,0],[{position:[.05,0],velocity:[0,0]}]).velocity[0]<0,"separation");
 check(api.space("ring",0,0,0).point.length===2,"ring");
 return count;
}
const defs=[["F54","interior","studio window office club workshop corridor machine car"],["F55","landscape","lake meadow snowForest tropical dunes cliffs pier"],["F68","cold","ice frost rime icicle hail glaze pattern needle floe chips slush avalanche"],["F72","fracture","crack fault chip shard fragment collapse dent tear layers crumble shed"],["F73","plant","grass reed wheat fern branch crown leaf petal bud vine ivy tendril root algae"],["F74","organic","coral mycelium spore pollen seed fluff cell membrane colony tentacle"],["F75","fauna","flock school swarm butterfly dragonfly moth firefly jellyfish ray snake"],["F76","character","breath blink gaze face speech sing gesture walk run jump turn weight sway dance"],["F82","space","star constellation comet asteroid meteor ring nebula galaxy pulsar prominence solarWind disk"]];
console.log('World and character references: '+testReferences(api,defs)+' assertions PASS');
