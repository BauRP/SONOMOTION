import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,name,stride] of [['03-walk','solo',.47],['03-walk','coat',.395],['03-walk','commuter',.45],['08-avatar','fan',0]]){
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
 const joints=[];
 scene.traverse(o=>{if(o.isBone&&o.parent.isBone)joints.push([o,o.position.length()]);});
 assert.equal(joints.length,48);
 assert.equal(typeof model.drawModel3D,'function');
 const count=name==='fan'?8:name==='solo'?1:6;
 const sample=(look,time)=>{
  const c=new Canvas(150,160),ctx=c.getContext('2d');
  ctx.translate(75,80);
  model.drawModel3D(ctx,150,160,{stageHeight:1.25,focusY:1.38,look,
   ensemble:stride?'walk':'fan',yaw:stride?64:178,softLight:true},time,{},(_,w,h)=>new Canvas(w,h));
  return Buffer.from(ctx.getImageData(0,0,150,160).data);
 };
 const shots=[];
 for(let i=0;i<count;i++){
  const pixels=sample(i,.31);
  assert(pixels.some(v=>v!==0));
  assert(shots.every(other=>!other.equals(pixels)));
  shots.push(pixels);
 }
 sample(0,3.87);
 for(let i=count-1;i>=0;i--)assert(shots[i].equals(sample(i,.31)),name+' seek '+i);
 model.disposeModel3D();
 const bounds={L:[],R:[]};
 let error=0;
 for(let k=0;k<480;k++){
  const f=k/480;
  mixer.setTime(clip.duration*f);
  scene.updateMatrixWorld(true);
  for(const [o,d] of joints)assert(Math.abs(o.position.length()-d)<1e-6);
  for(const side of ['L','R']){
   const foot=world(side+'Boot'),q=(f+(side==='L'?0:.5))%1;
   if(stride&&q<=.5){
    error=Math.max(error,Math.abs(foot.y-.085),Math.abs(foot.z-stride*(.5-2*q)));
   }
   bounds[side].push(world(side+'Hand').y);
  }
 }
 if(stride){
  assert(Math.abs(clip.duration-1.16)<1e-6);
  assert(error<.001,name+' stance error '+error);
 }else for(const a of Object.values(bounds))assert(Math.max(...a)-Math.min(...a)>.7);
 console.log(name,'480 poses, max ankle error (mm)',(error*1000).toFixed(3));
}

// Confirm that the actual render path uses each pack and respects custom backdrops.
const {render,emptySignal}=await import('../web/engine.js');
for(const [w,h] of [[384,216],[216,384],[240,240],[240,300]]){
 const ctx=new Canvas(w,h).getContext('2d');
 const calls=[];
 const stub=name=>({drawModel3D(c,width,height,options,time){
  calls.push({name,time,yaw:options.yaw,look:options.look});
 }});
 const images=Object.fromEntries(['solo','coat','commuter','fan'].map(n=>[n+'.glb',stub(n)]));
 function frame(scene,background){
  calls.length=0;
  render(ctx,{id:scene==='walk'?'03-walk-3d':'08-avatar-3d',scene},{},emptySignal(),2.28,w,h,{...images,background},{preview:true});
 }
 frame('walk');
 assert.equal(calls.filter(x=>x.name==='solo').length,1);
 assert(calls.some(x=>x.name==='coat')&&calls.some(x=>x.name==='commuter'));
 frame('avatar');
 assert.equal(new Set(calls.map(x=>x.time)).size,8);
 assert.equal(new Set(calls.map(x=>x.look)).size,8);
 frame('avatar',new Canvas(32,32));
 assert.equal(calls.length,0);
}
console.log('Ensemble routing / user background PASS');
