// Original reference geometry, not a collision or material physics solver.
import {softBody,transform} from './material-and-flex-motion.mjs';
export const softModes=Object.freeze(['jelly','rubber','sponge','pillow','balloon','film','shell','fold','wave']);
export const changeModes=Object.freeze(['crystal','freeze','thaw','condense','dry','swell','dissolve','erode','oxidize','delaminate']);
const valid=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function materialMesh(mode,{resolution=16,time=0,amount=.5,size=1,origin=[0,0,0]}={}){
 const soft=softModes.includes(mode);
 if((!soft&&!changeModes.includes(mode))||!Number.isInteger(resolution)||resolution<2||resolution>64||!valid(time,-10000,10000)||!valid(amount,0,1)||!valid(size,.001,10)||!Array.isArray(origin)||origin.length!==3||!Array.from(origin).every(x=>valid(x,-100,100)))throw RangeError('material mesh');
 const points=[],attributes=[],triangles=[],stride=resolution+1;
 for(let y=0;y<=resolution;y++)for(let x=0;x<=resolution;x++){
 const u=x/resolution,v=y/resolution;
 if(soft){const a=softBody(mode,2*u-1,2*v-1,time,amount);points.push(a.map((q,i)=>origin[i]+size*q));attributes.push({mask:1,roughness:null});}
 else{const a=transform(mode,u,v,time,amount);points.push([origin[0]+size*(u+a.offset[0]),origin[1]+size*(v+a.offset[1]),origin[2]]);attributes.push({mask:a.mask,roughness:a.roughness});}
 if(x<resolution&&y<resolution){const i=y*stride+x;triangles.push([i,i+1,i+stride],[i+1,i+stride+1,i+stride]);}}
 return {points,attributes,triangles};
}
