import assert from 'node:assert/strict';
import {candidateGaze,candidateGazeSafe,applyCandidateGaze} from './candidate-player.mjs';
const src=new Uint8ClampedArray(24*32*4);
for(let y=0;y<32;y++)for(let x=0;x<24;x++){const i=(y*24+x)*4;src[i]=src[i+1]=src[i+2]=x>=11&&x<=13&&y>=10&&y<=13?50:210;src[i+3]=255;}
assert(candidateGazeSafe(src));
for(const amount of [-.8,.8]){
 const out=src.slice();assert(applyCandidateGaze(out,amount,new Uint8ClampedArray(src.length)));assert.notDeepEqual(out,src);
 for(let y=0;y<32;y++)for(let x=0;x<24;x++){const i=(y*24+x)*4;assert.equal(out[i+3],src[i+3]);if(x<=8||x>=16||y<=8||y>=15)assert.deepEqual(out.slice(i,i+4),src.slice(i,i+4));}
}
const bad=src.slice();bad[(8*24+8)*4+3]=0;assert(!candidateGazeSafe(bad));assert(!applyCandidateGaze(bad,.8,new Uint8ClampedArray(src.length)));
for(const seed of [17,211,599])for(let i=0;i<2300;i++){const t=i/100,g=candidateGaze(t,seed);assert(Math.abs(g)<=.8);assert(Math.abs(g-candidateGaze(t+.00001,seed))<.001);}
