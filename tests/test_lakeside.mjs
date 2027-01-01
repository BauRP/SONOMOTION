import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['14-lake','lakeside']]){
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
 const fixed=['Pelvis','RKnee','LKnee','RWrist','LWrist'];
 const first=new Map();
 const flex=new Map();
 for(const side of ['L','R']){
  for(const part of ['Collar',...Array.from({length:5},(_,i)=>'Finger'+i+'Mid')]){
   const bone=scene.getObjectByName(side+part);
   assert(bone?.isBone);
   flex.set(bone,{initial:bone.quaternion.clone(),range:0});
  }
 }
 let separation=0,drift=0,turn=0;
 for(let i=0;i<=480;i++){
  mixer.setTime(i/60);
  scene.updateMatrixWorld(true);
  for(const [o,d] of bones)assert(Math.abs(o.position.length()-d)<1e-6,o.name);
  for(const [bone,state] of flex)
   state.range=Math.max(state.range,bone.quaternion.angleTo(state.initial));
  for(const n of fixed){
   if(!i)first.set(n,world(n));
   drift=Math.max(drift,world(n).distanceTo(first.get(n)));
  }
  separation=Math.max(separation,Math.abs(world('RAnkle').z-world('LAnkle').z));
  turn=Math.max(turn,scene.getObjectByName('Head').quaternion.angleTo(scene.quaternion));
 }
 for(const [bone,state] of flex)assert(state.range>.05,bone.name+' frozen');
 console.log({drift,separation,turn});
 assert(drift<.0001&&separation>.12&&turn>.15);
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
