import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['55-ink-samurai','ronin']]){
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
 assert.equal(clip.duration,8);
 const anchors=['LBoot','RBoot','Scabbard','RHand'];
 const initial=new Map();
 const extra=['RClavicle','LClavicle','RStrand0End','LStrand3End','LDigit1_1'].map(n=>{
  const joint=scene.getObjectByName(n);
  assert(joint?.isBone);
  return {joint,first:joint.quaternion.clone(),span:0};
 });
 let grip=0;
 let wave=0,turn=0,error=0;
 for(let i=0;i<=480;i++){
  mixer.setTime(i/60);
  scene.updateMatrixWorld(true);
  for(const [o,length] of bones)assert(Math.abs(o.position.length()-length)<1e-6);
  if(!i){
   for(const n of [...anchors,'Fabric0_8'])initial.set(n,world(n));
   initial.set('Head',scene.getObjectByName('Head').quaternion.clone());
  }
  for(const e of extra)e.span=Math.max(e.span,e.first.angleTo(e.joint.quaternion));
  const sword=world('Scabbard');
  for(let j=0;j<4;j++){
   const knuckle=world('RDigit'+j+'_1');
   grip=Math.max(grip,Math.hypot(knuckle.x-sword.x,knuckle.z-sword.z));
   assert(knuckle.y>sword.y&&knuckle.y<sword.y+.24);
  }
  for(const n of anchors)error=Math.max(error,world(n).distanceTo(initial.get(n)));
  for(const n of ['LBoot','RBoot'])assert(Math.abs(world(n).y-.085)<1e-5);
  wave=Math.max(wave,world('Fabric0_8').distanceTo(initial.get('Fabric0_8')));
  turn=Math.max(turn,scene.getObjectByName('Head').quaternion.angleTo(initial.get('Head')));
 }
 console.log({error,wave,turn,grip});
 for(const e of extra)assert(e.span>.02,e.joint.name);
 assert(grip<.042,'fingers too far from grip');
 assert(error<.001 && wave>.05 && turn>.25);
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
