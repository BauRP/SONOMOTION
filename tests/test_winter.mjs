import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['15-christmas','winter']]){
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
 const head=scene.getObjectByName('Head');
 const locks=Array.from({length:13},(_,i)=>scene.getObjectByName('Lock'+i+'End'));
 assert(locks.every(o=>o?.isBone&&o.parent.parent===head));
 const collar=scene.getObjectByName('LCollar');
 assert.equal(scene.getObjectByName('LShoulder').parent,collar);
 const initialLocks=locks.map(()=>new Vector3());
 let first,travel=0,turn=0,hairTravel=0;
 for(let i=0;i<=480;i++){
  mixer.setTime(i/60);
  scene.updateMatrixWorld(true);
  for(const [o,d] of bones)assert(Math.abs(o.position.length()-d)<1e-6,o.name);
  locks.forEach((o,k)=>{
   const v=head.worldToLocal(o.getWorldPosition(new Vector3()));
   if(!i)initialLocks[k].copy(v);
   const displacement=v.distanceTo(initialLocks[k]);
   hairTravel=Math.max(hairTravel,displacement);
   if(i===480)assert(displacement<1e-5);
  });
  const local=head.worldToLocal(world('Pom'));
  if(!i)first=local.clone();
  travel=Math.max(travel,local.distanceTo(first));
  turn=Math.max(turn,head.quaternion.angleTo(scene.quaternion));
  assert(world('Pelvis').length()<1e-6);
  if(i===480)assert(local.distanceTo(first)<1e-5);
 }
 assert(hairTravel>.008&&hairTravel<.04);
 assert(travel>.035&&turn>.16);
 console.log(name,'481 poses, anchored coat, head and hat PASS');
 function frame(t,yaw){
  const canvas=new Canvas(300,360),g=canvas.getContext('2d');
  g.translate(150,180);
  model.drawModel3D(g,300,360,{yaw,softLight:true},t,{},(_,w,h)=>new Canvas(w,h));
  const pixels=Buffer.from(g.getImageData(0,0,300,360).data);
  let area=0;
  for(let y=0;y<360;y++)for(let x=0;x<300;x++)if(pixels[(y*300+x)*4+3]){
   assert(x>0&&y>0&&x<299&&y<359,'crop');
   area++;
  }
  assert(area>3500);
  return pixels;
 }
 const start=frame(0,0);
 for(let i=0;i<24;i++)frame(i*clip.duration/24,i*15);
 assert(start.equals(frame(clip.duration,0)));
 model.disposeModel3D();
 console.log(name,'24 angles, loop PASS');
}
