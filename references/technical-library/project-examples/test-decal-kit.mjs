import assert from 'node:assert/strict';
import {markModes,surfaceDecal} from './decal-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-7;
for(const [w,h] of [[1,1],[1,7],[7,1],[16,16],[23,19],[19,23]]){const size=w*h,surface=Float32Array.from({length:size},(_,i)=>(i%5)/4),contact=Uint8ClampedArray.from({length:size},(_,i)=>[0,32,128,255][i%4]),orig=surface.slice(),mask=contact.slice();
 for(const mode of markModes)for(const time of [0,.3,2,1e6])for(const strength of [0,.5,1]){
  const q=surfaceDecal(mode,w,h,{surface,contact,time,strength}),r=surfaceDecal(mode,w,h,{surface,contact,time,strength});ok(q.alpha.length===size&&q.alpha.every((v,i)=>v===r.alpha[i]),'deterministic');
  for(let i=0;i<size;i++){ok(Number.isFinite(q.heightDelta[i])&&Number.isFinite(q.roughnessDelta[i]),'finite');if(contact[i]===0||strength===0)ok(q.alpha[i]===0&&q.heightDelta[i]===0&&q.roughnessDelta[i]===0,'no contact');
   if(mode==='wet'){ok(q.alpha[i]===new Uint8ClampedArray([contact[i]*Math.exp(-time*.5)*strength])[0],'evaporation');ok(near(q.roughnessDelta[i],-.65*contact[i]/255*Math.exp(-time*.5)*strength),'wet roughness');}}
  ok(surface.every((v,i)=>v===orig[i])&&contact.every((v,i)=>v===mask[i]),'input untouched');q.alpha[0]=99;ok(r.alpha[0]!==99||r.alpha[0]===surfaceDecal(mode,w,h,{surface,contact,time,strength}).alpha[0],'independent');}
}
for(const f of [()=>surfaceDecal('wet',1,1,{surface:new Float32Array([NaN]),contact:new Uint8ClampedArray([255])}),()=>surfaceDecal('dust',2,2,{surface:new Float32Array(4),contact:new Uint8ClampedArray(1)}),()=>surfaceDecal('crack',1,1,{surface:new Float32Array(1),contact:new Uint8ClampedArray(1),points:Array(2)})]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid');}
console.log('Decal kit: '+n+' assertions PASS');
