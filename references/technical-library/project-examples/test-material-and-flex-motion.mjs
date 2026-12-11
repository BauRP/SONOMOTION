import * as api from './material-and-flex-motion.mjs';
function runChecks(api,spec){
 let count=0;function check(v,msg){count++;if(!v)throw Error(msg)}
 function finite(v){if(typeof v==="number")return Number.isFinite(v);if(typeof v==="boolean")return true;if(Array.isArray(v))return v.every(finite);return v&&Object.values(v).every(finite)}
 const args={dance:(i)=>[i/12,(i%5)/4,i],viscous:i=>[(i%7)/6,(i%9)/8,i/6,(i%5)/4,(i%3)/2],thermal:i=>[(i%7)/6,(i%9)/8,i/6,(i%5)/4,i],electric:i=>[i/7,i,(i%5)/4],granular:i=>[i,i/9,(i%5)/4],strands:i=>[i/6,(i%5)/4,i,16],flexible:i=>[(i%7)/6,(i%9)/8,i/6,(i%5)/4],softBody:i=>[(i%7)/3-1,(i%9)/4-1,i/6,(i%5)/4],transform:i=>[(i%7)/6,(i%9)/8,i/6,(i%5)/4]};
 for(const [id,name,variants] of spec)for(const k of variants)for(let i=0;i<45;i++){
 const a=args[name](i),v=api[name](k,...a);
 check(finite(v),id+k+" finite");check(JSON.stringify(v)===JSON.stringify(api[name](k,...a)),id+k+" deterministic");
 if(name==="viscous")check(v.viscosity>0&&v.roughness>=0&&v.roughness<=1&&v.emission>=0&&v.emission<=1,"viscous bounds");
 if(name==="thermal"||name==="electric")check(v.alpha>=0&&v.alpha<=1,"alpha");
 if(name==="thermal")check(v.emission>=0&&v.emission<=1,"emission");
 if(name==="strands")check(v.points.length===17&&v.points[0].every(x=>x===0),"pinned root");
 if(name==="flexible"&&v.pinned)check(Math.abs(v.point[2])<1e-12,"pinned depth");
 if(name==="granular")check(v.radius>0&&v.position[1]<=.9,"grain");
 if(name==="transform")check(v.mask>=0&&v.mask<=1&&v.roughness>=0&&v.roughness<=1,"material bounds");
 }
 check(api.electric("arc",0,1,1).points[0][0]===0&&api.electric("arc",0,1,1).points.at(-1)[0]===1,"arc ends");
 check(api.viscous("ferro",0,0,0,.5,1).height>api.viscous("ferro",0,0,0,.5,0).height,"magnetic field");
 check(api.dance("crowd",.3,.8,1).root[0]!==api.dance("crowd",.3,.8,2).root[0],"independent crowd");
 check(api.transform("dissolve",.2,.3,2,1).mask<=api.transform("dissolve",.2,.3,0,1).mask,"dissolve monotonic");
 check(api.flexible("rope",0,.5,1,1).point[1]===0&&api.flexible("rope",1,.5,1,1).point[1]===0,"rope pins");
 return count;
}
const spec=[["F42","dance",["weight","step","shoulder","wave","ballet","dj","sway","crowd"]],["F67","viscous",["lava","magma","resin","wax","honey","syrup","oil","gel","slime","mercury","metal","ferro"]],["F69","thermal",["ember","brand","ashAir","ashBed","scale","cracks","char","melt","boil","evaporate","shimmer"]],["F70","electric",["arc","corona","ball","filament","sphere","pulse","magnetic"]],["F71","granular",["sand","dune","gravel","pebble","rubble","sawdust","shaving","pellet","grain","scree","slide"]],["F77","strands",["strand","curl","bang","braid","tail","beard","moustache","mane","fur","feather","wing"]],["F78","flexible",["flag","banner","sail","curtain","scarf","cape","ribbon","fringe","tassel","cord","rope","chain","cable","net","web"]],["F79","softBody",["jelly","rubber","sponge","pillow","balloon","film","shell","fold","wave"]],["F83","transform",["crystal","freeze","thaw","condense","dry","swell","dissolve","erode","oxidize","delaminate"]]];
console.log('Reference material and flexible motion: '+runChecks(api,spec)+' assertions PASS');
