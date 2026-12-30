import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {configureMeshGPU} from '../web/expansion_scenes.js';
import {loadModel3D} from '../web/model3d.js';

// GLTFLoader's embedded-image path needs browser globals under Node.
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()));
const bytes=name=>new Uint8Array(readFileSync(new URL('../research/animation/'+name,import.meta.url))).buffer;
const glb=bytes('Models/CesiumMan/glTF-Binary/CesiumMan.glb');
const actor=await loadModel3D(glb);
const layer={type:'model3d',asset:'hero.glb',signal:'bass',moveX:.1};
const preset={scene:'layers',layers:[layer]};
function frame(t,w=320,h=180,bass=0,model=actor){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d');
 render(ctx,preset,{}, {...emptySignal(),bass},t,w,h,{'hero.glb':model});
 const rgba=ctx.getImageData(0,0,w,h).data;
 assert(rgba.some((a,i)=>i%4===3&&a>0),'no model pixels');
 return Buffer.from(rgba);
}
const differs=(a,b)=>assert(!a.equals(b),'unchanged frame');
for(const [w,h] of [[320,180],[180,320],[200,200],[160,200]]){
 const a=frame(.25,w,h);
 differs(a,frame(.8,w,h));
 assert(a.equals(frame(15/60,w,h)));
 differs(a,frame(.25,w,h,1));
 assert(a.equals(frame(.25,w,h)));
}
const a=frame(.25);
assert.equal(actor.clipCount,1);
configureMeshGPU(true);
try{
 // The test canvas has no WebGL2. Ensure a failed context falls back to CPU.
 const fallback=frame(.25);
 assert(a.equals(fallback));
}finally{configureMeshGPU(false);}
layer.yaw=90;differs(a,frame(.25));layer.yaw=0;
layer.speed=0;assert(frame(1).equals(frame(7)));layer.speed=1;
for(const s of ['left','right']){
 const hand=await loadModel3D(bytes('hands/'+s+'.glb'));
 frame(0,240,240,0,hand);hand.disposeModel3D();
}
const controller=new AbortController();controller.abort();
await assert.rejects(loadModel3D(glb,controller.signal),{name:'AbortError'});
await assert.rejects(loadModel3D(new ArrayBuffer(80)));
const bad=glb.slice(0),buf=Buffer.from(bad),i=buf.indexOf('"mimeType"');
assert(i>0);buf.write('"uri"     ',i);await assert.rejects(loadModel3D(bad),/GLB/);
actor.disposeModel3D();actor.disposeModel3D();assert.throws(()=>frame(0),/выгружена/);
console.log('GLB skinning, animation, seek, four layouts, music, rotation, static hands, abort and offline validation PASS');

// A small triangle travels four times its width beyond the bind pose.
// The camera must hold still, contain both extrema and survive reverse seeks.
function travellingMesh(){
 const bin=Buffer.from(new Float32Array([-.5,-.5,0,.5,-.5,0,0,.5,0,0,1,0,0,0,4,0,0]).buffer);
 const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:bin.length}],
  bufferViews:[[0,36],[36,8],[44,24]].map(([byteOffset,byteLength])=>({buffer:0,byteOffset,byteLength})),
  accessors:[{type:'VEC3',count:3,min:[-.5,-.5,0],max:[.5,.5,0]},
   {type:'SCALAR',count:2,min:[0],max:[1]},{type:'VEC3',count:2}]
   .map((a,bufferView)=>({...a,bufferView,componentType:5126})),
  animations:[{samplers:[{input:1,output:2}],channels:[{sampler:0,target:{node:0,path:'translation'}}]}]};
 const str=JSON.stringify(doc),json=Buffer.from(str.padEnd(Math.ceil(str.length/4)*4));
 const ints=(...n)=>Buffer.from(new Uint32Array(n).buffer);
 return new Uint8Array(Buffer.concat([ints(0x46546c67,2,28+json.length+bin.length,json.length,0x4e4f534a),
  json,ints(bin.length,0x004e4942),bin])).buffer;
}
const traveller=await loadModel3D(travellingMesh());
const last=frame(.999,200,200,0,traveller),first=frame(0,200,200,0,traveller);
differs(first,last);
assert(last.equals(frame(.999,200,200,0,traveller)));
traveller.disposeModel3D();
console.log('Fixed camera for travelling GLB, reverse seek PASS');
