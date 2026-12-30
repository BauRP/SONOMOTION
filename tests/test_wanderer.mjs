import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Canvas} from 'skia-canvas';
import {GLTFLoader} from '../web/GLTFLoader.js';
import {AnimationMixer,Vector3} from '../web/three.module.min.js';
import {loadModel3D} from '../web/model3d.js';

const data=execFileSync(process.env.PYTHON||'python',['-c',
 "import zipfile;from server import read_preset;from pathlib import Path;import sys;"+
 "p=Path('experimental/63-neon-wanderer-3d.mvpreset');assert read_preset(p,check_resources=True)['scene']=='neonWanderer';"+
 "sys.stdout.buffer.write(zipfile.ZipFile(p).read('wanderer.glb'))"]);
const bytes=new Uint8Array(data).buffer;
const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'');
const mixer=new AnimationMixer(scene);
assert.deepEqual(animations.map(a=>a.name),['Look','Walk']);
const bones=[];
scene.traverse(o=>{if(o.isBone)bones.push(o);});
assert.equal(bones.length,49);
assert.equal(bones.filter(b=>b.name.includes('Digit')).length,30);
const world=b=>b.getWorldPosition(new Vector3());
const boots=['LBoot','RBoot'].map(n=>scene.getObjectByName(n));
for(const [index,anim] of animations.entries()){
 mixer.stopAllAction();
 mixer.clipAction(anim).reset().play();
 let lift=0;
 for(let i=0;i<=240;i++){
  mixer.setTime(i/240*anim.duration);
  scene.updateMatrixWorld(true);
  const heights=boots.map(b=>world(b).y);
  lift=Math.max(lift,...heights);
  assert(Math.abs(Math.min(...heights)-.085)<.0002,'support foot');
  for(const b of bones){
   if(b.parent.isBone)assert(Math.abs(world(b).distanceTo(world(b.parent))-b.position.length())<1e-5);
  }
 }
 assert(index?lift>.20:lift<.086);
}
const model=await loadModel3D(bytes);
function render(time,yaw,clip){
 const c=new Canvas(220,320),g=c.getContext('2d');
 g.translate(110,160);
 model.drawModel3D(g,220,320,{yaw,clip,neonRim:true},time,{},(_,w,h)=>new Canvas(w,h));
 const pixels=Buffer.from(g.getImageData(0,0,220,320).data);
 let count=0;
 for(let y=0;y<320;y++)for(let x=0;x<220;x++)if(pixels[(220*y+x)*4+3]){
  count++;
  assert(x>0&&x<219&&y>0&&y<319,'clipped');
 }
 assert(count>5600);
 return pixels;
}
const first=render(.32,180,0);
for(let i=0;i<24;i++)render(i/24,15*i,i%2);
assert(first.equals(render(.32,180,0)));
model.disposeModel3D();
console.log('Wanderer: 49 bones, stance, walk, 24 views and repeat seek PASS');
