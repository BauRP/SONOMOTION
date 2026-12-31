import {armContinuity} from './arm_continuity.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['41-alien-chamber','pod'],['77-ballet-light','ballet']]){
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
 const pod=name==='pod';
 const checkArm=armContinuity(scene);
 if(pod)assert(clip.tracks.every(t=>t.name.startsWith('Lock')));
 let error=0,drift=0;
 const startPose=new Map();
 for(let i=0;i<=1152;i++){
  const time=i/1152*clip.duration;
  mixer.setTime(time);
  scene.updateMatrixWorld(true);
  checkArm?.();
  for(const [o,length] of bones){
   const a=new Vector3().setFromMatrixPosition(o.matrixWorld);
   const b=new Vector3().setFromMatrixPosition(o.parent.matrixWorld);
   assert(Math.abs(a.distanceTo(b)-length)<1e-5,o.name);
  }
  if(pod){
   for(const n of ['RHand','LHand','Head','Lock0_0','Lock0_6']){
    const p=world(n);
    if(!i)startPose.set(n,p);
    const d=p.distanceTo(startPose.get(n));
    if(n==='Lock0_6')drift=Math.max(drift,d);
    else assert(d<1e-5,n);
   }
   assert(world('RHand').distanceTo(world('LHand'))>.22);
  }else{
   assert(world('LToe').length()<.00015,'pointe slipped');
   for(const [j,n] of ['Pelvis','RTip','LTip','RToe','Head'].entries()){
    const p=model.ballet(time,j),q=world(n);
    error=Math.max(error,Math.hypot(p.x-q.x,p.y-q.y));
   }
  }
 }
 if(pod)assert(drift>.01,'hair motion');
 else assert(error<.001,'effect drift '+error);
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
 console.log(name,{error,drift},'24 angles, loop PASS');
}
