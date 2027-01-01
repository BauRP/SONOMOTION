import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {filmDollPose} from '../web/engine.js';
import {loadModel3D,poseFigurine} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [side,key] of ['mid','bass','high'].entries()){
 const name='doll-'+key,file='42-film-dolls';
 const data=execFileSync(process.env.PYTHON||'python',['-c',
  "import zipfile,sys;from pathlib import Path;from server import read_preset;"+
  "p=Path(sys.argv[1]);read_preset(p,check_resources=True);"+
  "sys.stdout.buffer.write(zipfile.ZipFile(p).read(sys.argv[2]))",
  'experimental/'+file+'-3d.mvpreset',name+'.glb'],{maxBuffer:4*1024*1024});
 const bytes=new Uint8Array(data).buffer;
 const model=await loadModel3D(bytes);
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'');
 const mixer=new AnimationMixer(scene);
 const clip=animations[0];
 assert(clip.duration>0);
 mixer.clipAction(clip).play();
 const world=n=>scene.getObjectByName(n).getWorldPosition(new Vector3());
 const bones=[];
 scene.traverse(o=>{if(o.isBone&&o.parent.isBone)bones.push([o,o.position.length()]);});
 assert.equal(bones.filter(([o])=>o.name.includes('Digit')).length,30);
 const joints=Object.create(null);
 scene.traverse(o=>{if(o.isBone)joints[o.name]=o;});
 assert.equal(Object.keys(joints).length,58);
 const support=side===2?'RToe':'LToe';
 const anchor=new Vector3(side===2?-.111:.111,0,.028);
 const signatures=new Set();
 function image(pose){
  const canvas=new Canvas(224,224),ctx=canvas.getContext('2d');
  ctx.translate(112,112);
  model.drawModel3D(ctx,224,224,{stageHeight:2.37,softLight:true,pose,figurine:side},0,{},(_,w,h)=>new Canvas(w,h));
  return Buffer.from(ctx.getImageData(0,0,224,224).data);
 }
 const neutral=filmDollPose(side,{from:0,index:0,age:1});
 const initial=image(neutral);
 for(let index=1;index<=15;index++){
  for(let i=0;i<=30;i++){
   const pose=filmDollPose(side,{from:index-1,index,age:i/60});
   mixer.setTime(i/60);
   poseFigurine(joints,side,pose);
   scene.updateMatrixWorld(true);
   for(const k of ['L','R']){
    const elbow=joints[k+'Elbow'].quaternion;
    const shoulder=joints[k+'Shoulder'].quaternion;
    assert(elbow.clone().multiply(elbow).angleTo(joints[k+'Forearm'].quaternion)<1e-6);
    assert(Number.isFinite(shoulder.w) && Math.abs(shoulder.w)<.9999999);
   }
   assert(world(support).distanceTo(anchor)<1e-6);
   for(const [o,length] of bones){
    const a=new Vector3().setFromMatrixPosition(o.matrixWorld);
    const b=new Vector3().setFromMatrixPosition(o.parent.matrixWorld);
    assert(Math.abs(a.distanceTo(b)-length)<1e-6,o.name);
   }
   for(const tip of ['RTip','LTip','RToe','LToe']){
    const v=world(tip);
    assert(Math.abs(v.x)<.96&&v.y>=-1e-6&&v.y<2.37,tip);
   }
   if(i===30){
    signatures.add(JSON.stringify(world('RTip').toArray().concat(world('LTip').toArray())));
    assert(!image(pose).equals(initial));
   }
  }
 }
 assert.equal(signatures.size,15);
 assert(image(neutral).equals(initial));
 model.disposeModel3D();
 console.log(key,'15 distinct poses, 465 samples, fixed pointe and seek PASS');
}

// Identical poses may be shared only within a panel and resolution.
const {render,emptySignal}=await import('../web/engine.js');
const counts=[0,0,0],images={};
for(const [i,key] of ['mid','bass','high'].entries()){
 images['doll-'+key+'.glb']={drawModel3D(){counts[i]++;}};
}
const events=counts.map(()=>({index:0,from:0,age:1}));
const canvas=new Canvas(640,360);
function frame(t,tier=0){
 render(canvas.getContext('2d'),{scene:'filmDolls',texts:[]},{},
  {...emptySignal(),filmDollMotion:events},t,canvas.width,canvas.height,images,{preview:true,adaptiveTier:tier});
}
for(let i=0;i<60;i++)frame(i/60);
assert.deepEqual(counts,[1,1,1]);
events[1].index=7;frame(1);
assert.deepEqual(counts,[1,2,1]);
canvas.width=320;canvas.height=180;frame(1);
assert.deepEqual(counts,[2,3,2]);
console.log('Held pose reuse, isolated bass update and resize PASS');
