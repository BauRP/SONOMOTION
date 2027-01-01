import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['54-silk-echo','silkprofile'],['56-violet-headphones','violetprofile']]){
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
 assert.equal(clip.duration,8);
 assert.equal(bones.filter(([o])=>o.name.startsWith('Lock')).length,16*7);
 const ends=Array.from({length:16},(_,j)=>scene.getObjectByName('Lock'+j+'_6'));
 const start=[],travel=ends.map(()=>0);
 let error=0,turn=0;
 const head=scene.getObjectByName('Head');
 const first=head.quaternion.clone();
 const upper=name==='silkprofile'?['NearClavicle','FarClavicle','Drape'].map(key=>{
  const b=scene.getObjectByName(key);
  assert(b?.isBone);
  return {b,base:b.quaternion.clone(),delta:0};
 }):[];
 for(let i=0;i<=480;i++){
  const t=i/60;
  mixer.setTime(t);
  scene.updateMatrixWorld(true);
  for(const [o,d] of bones)assert(Math.abs(o.position.length()-d)<1e-6,o.name);
  for(const [j,key] of ['Ear','Eye'].entries()){
   const pos=world(key),p=model.profilePoint(t,j);
   error=Math.max(error,Math.hypot(p.x-pos.x,p.y-pos.y));
  }
  for(const item of upper)item.delta=Math.max(item.delta,item.b.quaternion.angleTo(item.base));
  turn=Math.max(turn,head.quaternion.angleTo(first));
  ends.forEach((bone,j)=>{
   // Measure free motion relative to the skull, excluding its own tilt.
   const local=head.worldToLocal(bone.getWorldPosition(new Vector3()));
   if(!i)start.push(local);
   travel[j]=Math.max(travel[j],local.distanceTo(start[j]));
   if(i===480)assert(local.distanceTo(start[j])<1e-5);
  });
 }
 for(const item of upper)assert(item.delta>.02,item.b.name);
 console.log(name,{turn,error,minTravel:Math.min(...travel)});
 assert(error<.0002&&turn>.06&&Math.min(...travel)>.015);
 function raster(t){
  const c=new Canvas(384,304),ctx=c.getContext('2d');
  ctx.translate(192,152);
  model.drawModel3D(ctx,380,300,{stageHeight:1.2,focusY:.5,softLight:true},t,{},(_,w,h)=>new Canvas(w,h));
  return Buffer.from(ctx.getImageData(0,0,384,304).data);
 }
 const frame=raster(0);
 assert(!frame.equals(raster(2.45)));
 assert(frame.equals(raster(8)));
 assert(frame.equals(raster(0)));
 model.disposeModel3D();
 console.log(name,'481 poses, anchors, hair and reverse seek PASS');
}
