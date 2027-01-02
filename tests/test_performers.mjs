import {armContinuity} from './arm_continuity.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const stock of [false,true])for(const [file,name,rate] of [['39-santa-beat','santa',1.44],['43-neon-dance','dancer',1.55]]){
 const data=execFileSync(process.env.PYTHON||'python',['-c',
  "import zipfile,sys;from pathlib import Path;from server import read_preset;"+
  "p=Path(sys.argv[1]);read_preset(p,check_resources=True);"+
  "sys.stdout.buffer.write(zipfile.ZipFile(p).read(sys.argv[2]))",
  stock?'Визуализации/'+file+'.mvpreset':'experimental/'+file+'-3d.mvpreset',name+'.glb'],{maxBuffer:4*1024*1024});
 const bytes=new Uint8Array(data).buffer;
 const model=await loadModel3D(bytes);
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'');
 assert.equal(animations.length,stock?3:1);
 const mixer=new AnimationMixer(scene);
 const clip=animations[0];
 assert(Math.abs(clip.duration*rate-16)<1e-5);
 mixer.clipAction(clip).play();
 const world=n=>scene.getObjectByName(n).getWorldPosition(new Vector3());
 const checkArm=armContinuity(scene);
 if(name==='dancer')assert(world('LShin').distanceTo(world('LBoot'))<.405);
 const bones=[];
 scene.traverse(o=>{if(o.isBone&&o.parent.isBone)bones.push([o,o.position.length()]);});
 assert.equal(bones.filter(([o])=>o.name.includes('Digit')).length,30);
 let error=0,maxBend=[0,0],maxLift=[0,0];
 for(let i=0;i<=640;i++){
  const time=i/640*clip.duration;
  mixer.setTime(time);
  scene.updateMatrixWorld(true);
  checkArm();
  for(const [o,length] of bones){
   const a=new Vector3().setFromMatrixPosition(o.matrixWorld);
   const b=new Vector3().setFromMatrixPosition(o.parent.matrixWorld);
   assert(Math.abs(a.distanceTo(b)-length)<1e-5,o.name);
  }
  const feet=['R','L'].map((p,k)=>{
   const a=world(p+'Arm'),b=world(p+'Forearm'),c=world(p+'Hand');
   const boot=world(p+'Boot');
   maxLift[k]=Math.max(maxLift[k],boot.y-.085);
   if(name==='dancer'){
    const mark=model.foot(time,k);
    error=Math.max(error,Math.hypot(mark.x-boot.x,.085+mark.lift-boot.y));
   }
   const angle=a.sub(b).angleTo(c.sub(b));
   maxBend[k]=Math.max(maxBend[k],Math.PI-angle);
   return boot.y;
  });
  assert(Math.abs(Math.min(...feet)-.085)<.001,'floating stance');
 }
 assert(maxBend.every(x=>x>1),'limited elbow range');
 assert(maxLift.every(x=>x>.05));
 assert(error<.001,'foot light drift');
 function frame(t,yaw){
  const canvas=new Canvas(300,360),g=canvas.getContext('2d');
  g.translate(150,180);
  model.drawModel3D(g,300,360,{yaw,softLight:true,performance:stock?name:undefined},t,{},(_,w,h)=>new Canvas(w,h));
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
 const cycle=stock?48/rate:clip.duration;
 for(let i=0;i<24;i++)frame(i*cycle/24,i*15);
 if(stock){
  // Seek back from a different phrase. The frame must be reproducible.
  assert(start.equals(frame(0,0)));
 }else assert(start.equals(frame(clip.duration,0)));
 model.disposeModel3D();
 console.log(name,'max foot light error mm',error*1000,'bend rad',maxBend,'24 angles, loop PASS');
}
