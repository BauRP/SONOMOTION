import assert from 'node:assert/strict';
import {fractureModes,fragmentGeometry} from './fragment-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-8;
const parts=Array.from({length:64},(_,i)=>({id:'p'+i,polygon:[[i*.04,.1],[i*.04+.03,.2],[i*.04+.07,.19],[i*.04+.04,.09]],target:[i*.02,-.3],depth:i*.01}));
for(const mode of Object.values(fractureModes).flat())for(const progress of [0,.01,.2,.5,.8,1])for(const strength of [0,.25,1,2])for(const direction of [[1,0],[0,-1],[2,3]]){
 const q=fragmentGeometry(mode,parts,progress,{origin:[.7,.1],direction,strength});
 for(let i=0;i<q.length;i++){const v=q[i],s=parts[i],c=[s.polygon.reduce((a,p)=>a+p[0],0)/4,s.polygon.reduce((a,p)=>a+p[1],0)/4];
 ok(v.id===s.id&&v.vertices.length===4,'identity');for(let k=0;k<4;k++){const [x,y]=s.polygon[k],dx=(x-c[0])*v.scale,dy=(y-c[1])*v.scale;ok(near(v.vertices[k][0],v.center[0]+dx*Math.cos(v.angle)-dy*Math.sin(v.angle))&&near(v.vertices[k][1],v.center[1]+dx*Math.sin(v.angle)+dy*Math.cos(v.angle)),'pivot');}
 if(mode==='layers')ok(near(v.depth,s.depth+strength*progress*progress*(3-2*progress)*(i+1)*.025),'layer depth');else ok(v.depth===s.depth,'depth stable');
 if(progress===1&&strength===1&&['magnet','restore','disassemble'].includes(mode))ok(v.center.every((x,k)=>near(x,s.target[k])),'exact target');
 if(progress===1&&strength===1&&['edge','crumble','shed'].includes(mode))ok(v.opacity===0,'fade');
 }
}
console.log('Fragment acceptance: '+n+' assertions PASS');
