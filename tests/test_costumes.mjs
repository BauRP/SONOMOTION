import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas,loadImage} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

globalThis.self=globalThis;
globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
for(const [file,resource] of [['67-monochrome-rain','rain'],['69-pigment-tide','paint']]){
 const data=execFileSync(process.env.PYTHON||'python',['-c',
  "import zipfile,sys;from pathlib import Path;from server import read_preset;"+
  "p=Path(sys.argv[1]);read_preset(p,check_resources=True);"+
  "sys.stdout.buffer.write(zipfile.ZipFile(p).read(sys.argv[2]))",
  'experimental/'+file+'-3d.mvpreset',resource+'.glb'],{maxBuffer:4*1024*1024});
 const bytes=new Uint8Array(data).buffer;
 const actor=await loadModel3D(bytes);
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'');
 const mixer=new AnimationMixer(scene);
 mixer.clipAction(animations[0]).play();
 const world=name=>scene.getObjectByName(name).getWorldPosition(new Vector3());
 let error=0;
 for(let i=-60;i<=360;i++){
  const t=i/60;
  mixer.setTime((t+6)%6);
  scene.updateMatrixWorld(true);
  for(const side of [-1,1]){
   let p;
   if(resource==='rain'){
    p=world(side<0?'DripLeft':'DripRight');
    assert(Math.abs(p.distanceTo(world('Umbrella'))-Math.hypot(.705,.783))<1e-5);
   }else{
    const prefix=side<0?'L':'R';
    const a=world(prefix+'Forearm'),b=world(prefix+'Hand');
    assert(a.y>1.015&&b.y<1.015);
    p=a.lerp(b,(1.015-a.y)/(b.y-a.y));
   }
   error=Math.max(error,Math.hypot(actor.contact(t,side)+p.x,actor.contact(t,side,1)-p.y));
  }
 }
 assert(error<.001,'effect anchor drift '+error);
 function view(t,yaw){
  const canvas=new Canvas(320,360),g=canvas.getContext('2d');
  g.translate(160,180);
  actor.drawModel3D(g,320,360,{yaw},t,{},(_,w,h)=>new Canvas(w,h));
  const pixels=Buffer.from(g.getImageData(0,0,320,360).data);
  let area=0;
  for(let y=0;y<360;y++)for(let x=0;x<320;x++)if(pixels[(y*320+x)*4+3]){
   assert(x>0&&y>0&&x<319&&y<359);
   area++;
  }
  assert(area>5000);
  return pixels;
 }
 const start=view(0,180);
 for(let i=0;i<24;i++)view(i/4,i*15);
 assert(start.equals(view(6,180)));
 actor.disposeModel3D();
 console.log(file,'max error (mm)',error*1000,'24 angles, loop PASS');
}
