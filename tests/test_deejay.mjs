import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

import {render,choreographyTime,emptySignal} from '../web/engine.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name] of [['23-chrome-dj','mixer'],['37-cyan-crowd','concert'],['33-neon-hex','hexdesk']]){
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
 assert.equal(clip.duration,12);
 const tips=['R','L'].map(p=>[.077,.085,.079,.065,.068].map((length,k)=>({
  joint:scene.getObjectByName(p+'Digit'+k+'_2'),length:length*.23
 })));
 const hair=scene.getObjectByName('Hair');
 const hairStart=hair?.quaternion.clone();
 let hairArc=0;
 const peak=[0,0],press=[0,0],last=new Map();
 let error=0,wrist=0,elbow=0,jump=0;
 for(let i=0;i<=1536;i++){
  const time=i/1536*clip.duration;
  mixer.setTime(time);
  scene.updateMatrixWorld(true);
  if(hair)hairArc=Math.max(hairArc,hairStart.angleTo(hair.quaternion));
  for(const [o,length] of bones){
   const a=new Vector3().setFromMatrixPosition(o.matrixWorld);
   const b=new Vector3().setFromMatrixPosition(o.parent.matrixWorld);
   assert(Math.abs(a.distanceTo(b)-length)<1e-5,o.name);
  }
  for(const [j,p] of ['R','L'].entries()){
   const [a,b,c,d]=['Arm','Forearm','Hand','Tip'].map(n=>world(p+n));
   // Evaluate actual distal phalanges independently of the animated marker.
   for(const [k,{joint,length}] of tips[j].entries()){
    const end=new Vector3(0,-length,0).applyMatrix4(joint.matrixWorld);
    if(k===0)assert(end.distanceTo(d)<1e-5,name+' index target');
    assert(end.y>=1.0419,name+' below deck');
    if(k&&d.y<1.044)assert(end.y>d.y+.008,name+' stray finger press');
   }
   const fore=c.clone().sub(b);
   wrist=Math.max(wrist,fore.angleTo(d.clone().sub(c))*180/Math.PI);
   elbow=Math.max(elbow,fore.angleTo(b.clone().sub(a))*180/Math.PI);
   const pt=model.controls(time,j);
   error=Math.max(error,Math.hypot(d.x-pt.x,d.y-pt.y));
   peak[j]=Math.max(peak[j],d.y);
   if(d.y<1.044){
    assert(Math.abs(d.z-.48)<.002);
    assert(Math.abs(d.x)<.306);
    press[j]++;
   }
   for(const part of ['Arm','Forearm','Hand']){
    const n=p+part,q=scene.getObjectByName(n).quaternion;
    if(last.has(n))jump=Math.max(jump,last.get(n).angleTo(q)*180/Math.PI);
    last.set(n,q.clone());
   }
  }
 }
 console.log(name,{peak,press,wrist,elbow,error,jump});
 assert(press.every(n=>n>50)&&peak.every(y=>name==='hexdesk'?y>1.10&&y<1.12:y>1.95&&y<2.12));
 assert(wrist<52&&elbow<130&&jump<4);
 assert(error<.002);
 if(name!=='concert')assert(hair&&hairArc>.08&&hairArc<.4);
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
 if(name==='hexdesk'){
  const song={n:1200,tempo:{confidence:1,periodFrames:36},firstBeatFrame:0};
  for(let i=0;i<32;i++){
   const t=choreographyTime(song,i*.3,'neonHex');
   assert(Math.abs(t-i*.375)<1e-6);
   assert(Math.abs(model.controls(t,i%2).y-1.042)<.001);
   assert(model.controls(t,1-i%2).y>1.06);
  }
  const art=await loadImage('web/neon-hex-dj.webp');
  const cover=new Canvas(1440,960);
  cover.getContext('2d').fillRect(0,0,1440,960);
  const scene={scene:'neonHex',texts:[],images:[]};
  for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
   const g=new Canvas(w,h).getContext('2d');
   const capture=(actor,photo,t)=>{
    g.reset();
    render(g,scene,{},emptySignal(),t,w,h,{'neon-hex-dj.webp':art,'hexdesk.glb':actor,cover:photo});
    return Buffer.from(g.getImageData(0,0,w,h).data);
   };
   const first=capture(model,null,0);
   assert(first.equals(capture(null,null,0)));
   assert(capture(null,null,3.25).equals(capture(model,null,3.25)));
   assert(first.equals(capture(model,null,0)));
   assert(capture(model,cover,0).equals(capture(null,cover,0)));
  }
  console.log('Alternating contact, four formats, seek and custom cover PASS');
 }
 model.disposeModel3D();
 console.log(name,'24 angles, loop PASS');
}
