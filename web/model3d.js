// Local glTF 2.0 layer. This module is lazy: no GL context for ordinary presets.
import {GLTFLoader} from './GLTFLoader.js';
import {AnimationMixer, Box3, DirectionalLight, HemisphereLight, LoadingManager,
 Matrix4, Quaternion, OrthographicCamera, Scene, Vector3, WebGLRenderer} from './three.module.min.js';
import {meshGPUEnabled} from './expansion_scenes.js';

function check(ok){
 if(!ok)throw Error('Нужна автономная GLB 2.0 с треугольной сеткой и встроенными ресурсами');
}
function inspect(bytes){
 check(bytes instanceof ArrayBuffer&&bytes.byteLength>=28&&bytes.byteLength<=32*1024*1024);
 const view=new DataView(bytes),u=i=>view.getUint32(i,true),n=u(12);
 check(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.byteLength&&u(16)===0x4e4f534a&&n<=4194304&&28+n<=bytes.byteLength);
 check(u(n+24)===0x004e4942&&u(n+20)===bytes.byteLength-n-28);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
 check(doc.asset?.version==='2.0'&&doc.buffers?.length===1&&doc.buffers[0].uri===undefined&&doc.buffers[0].byteLength<=u(n+20));
 check(doc.scenes?.length===1&&doc.nodes?.length<=1024&&doc.meshes?.length<=128&&(doc.animations?.length??0)<=64);
 check([...(doc.extensionsUsed||[]),...(doc.extensionsRequired||[])].every(x=>x==='KHR_materials_unlit'));
 check((doc.skins||[]).every(skin=>skin.joints?.length>0&&skin.joints.length<=256));
 check((doc.animations||[]).every(clip=>clip.channels?.length>0&&clip.channels.length<=1024));
 check((doc.images||[]).length<=16&&(doc.images||[]).every(x=>x.uri===undefined&&Number.isInteger(x.bufferView)&&/^image\/(png|jpeg|webp)$/.test(x.mimeType)));
 const seen=new Set();
 function walk(i,d){
  check(d<=64&&Number.isInteger(i)&&doc.nodes[i]&&!seen.has(i));seen.add(i);
  for(const j of doc.nodes[i].children||[])walk(j,d+1);
 }
 for(const i of doc.scenes[0].nodes||[])walk(i,0);
 let total=0;
 for(const a of doc.accessors||[]){
  check(Number.isInteger(a.count)&&a.count>0&&a.count<=600000);
  total+=a.count;check(total<=4000000);
 }
 let verts=0,indices=0;
 for(const i of seen){
  const node=doc.nodes[i];
  if(node.mesh===undefined)continue;
  for(const p of doc.meshes[node.mesh].primitives){
   check((p.mode??4)===4&&(p.targets?.length??0)<=32);
   const count=doc.accessors[p.attributes.POSITION].count;
   verts+=count;indices+=p.indices===undefined?count:doc.accessors[p.indices].count;
  }
 }
 check(verts>0&&verts<=200000&&indices<=600000);
}

// Rasterize the very same posed vertices with a depth buffer on CPU-only systems.
// Sample the base map with affine UVs under the orthographic camera.
// Average posed triangle normals at shared vertices for stage costumes.
function software(canvas,meshes,camera,w,h,cache,makeCanvas,neon,smooth){
 const ctx=canvas.getContext('2d');
 if(cache.image?.width!==w||cache.image.height!==h){
  cache.image=ctx.createImageData(w,h);cache.depth=new Float32Array(w*h);
 }
 const pixels=cache.image.data,depth=cache.depth;
 pixels.fill(0);depth.fill(Infinity);
 const mvp=new Matrix4(),v=new Vector3();
 // A normal computed in screen space transforms back with the transpose
 // of the orthographic projection, including both axis flips.
 const sx=w*camera.projectionMatrix.elements[0]*.5;
 const sy=-h*camera.projectionMatrix.elements[5]*.5;
 const sz=camera.projectionMatrix.elements[10];
 for(const mesh of meshes){
  if(!mesh.visible)continue;
  const g=mesh.geometry,idx=g.index?.array,count=g.attributes.position.count;
  if(!cache.xyz||cache.xyz.length<3*count)cache.xyz=new Float32Array(3*count);
  const q=cache.xyz,color=mesh.material.color.clone().convertLinearToSRGB();
  const luminous=mesh.material.emissive?.getHex()>0;
  const map=mesh.material.map,uv=g.attributes.uv;
  let tex=null;
  if(map?.image&&uv){
   cache.maps??=new Map();
   tex=cache.maps.get(map);
   if(!tex){
    const ratio=Math.min(1,1024/Math.max(map.image.width,map.image.height));
    const tw=Math.max(1,Math.round(map.image.width*ratio)),th=Math.max(1,Math.round(map.image.height*ratio));
    const scratch=makeCanvas(ctx,tw,th).getContext('2d');
    scratch.drawImage(map.image,0,0,tw,th);
    tex=scratch.getImageData(0,0,tw,th);
    cache.maps.set(map,tex);
   }
  }
  mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
  for(let i=0;i<count;i++){
   mesh.getVertexPosition(i,v).applyMatrix4(mvp);
   q[3*i]=(v.x+1)*w*.5;q[3*i+1]=(1-v.y)*h*.5;q[3*i+2]=v.z;
  }
  // Reuse the scratch buffer across materials and frames. Derive normals
  // after skinning, so the lighting follows the elbow and forearm twist.
  let normals=null;
  if(smooth&&idx){
   if(!cache.normals||cache.normals.length<3*count)cache.normals=new Float32Array(3*count);
   normals=cache.normals;normals.fill(0,0,count*3);
   for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],d=3*idx[i+2];
    const x=q[b]-q[a],y=q[b+1]-q[a+1],z=q[b+2]-q[a+2];
    const u=q[d]-q[a],v=q[d+1]-q[a+1],w=q[d+2]-q[a+2];
    const nx=(y*w-z*v)*sx,ny=(z*u-x*w)*sy,nz=(x*v-y*u)*sz;
    for(let j=i;j<i+3;j++){
     const k=3*idx[j];normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;
    }
   }
   for(let k=0;k<count*3;k+=3){
    const x=normals[k],y=normals[k+1],z=normals[k+2],len=Math.hypot(x,y,z)||1;
    normals[k]=luminous?1:.68+.39*Math.max(0,(.27*x+.38*y+.89*z)/len)+.14*(1-Math.abs(z)/len)**3;
   }
  }
  for(let i=0;i<(idx?.length??count);i+=3){
   const a=3*(idx?idx[i]:i),b=3*(idx?idx[i+1]:i+1),d=3*(idx?idx[i+2]:i+2);
   const x=q[a],y=q[a+1],z=q[a+2],bx=q[b]-x,by=q[b+1]-y,dx=q[d]-x,dy=q[d+1]-y;
   const det=bx*dy-by*dx;if(!Number.isFinite(det)||Math.abs(det)<1e-6)continue;
   const left=Math.max(0,Math.floor(Math.min(x,q[b],q[d]))),right=Math.min(w-1,Math.ceil(Math.max(x,q[b],q[d])));
   const top=Math.max(0,Math.floor(Math.min(y,q[b+1],q[d+1]))),bottom=Math.min(h-1,Math.ceil(Math.max(y,q[b+1],q[d+1])));
   const bz=q[b+2]-z,dz=q[d+2]-z;
   const nx=(by*dz-bz*dy)*sx,ny=(bz*dx-bx*dz)*sy,nz=det*sz;
   const inv=1/Math.hypot(nx,ny,nz);
   const rim=(1-Math.abs(nz)*inv)**2;
   const light=luminous?1:.39+.65*Math.abs(.35*nx+.5*ny+.79*nz)*inv+.5*rim;
   const side=neon&&!luminous?nx*inv*Math.sign(nz):0;
   const cyan=93*Math.max(0,-side)**3,magenta=97*Math.max(0,side)**3;
   for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
    const rx=col+.5-x,ry=row+.5-y,f=(rx*dy-ry*dx)/det,k=(ry*bx-rx*by)/det;
    if(f<0||k<0||f+k>1)continue;
    const p=row*w+col,dist=z+bz*f+dz*k;if(dist>=depth[p])continue;
    let red=255,green=255,blue=255,alpha=255;
    if(tex){
     const u=(1-f-k)*uv.getX(a/3)+f*uv.getX(b/3)+k*uv.getX(d/3);
     const v=(1-f-k)*uv.getY(a/3)+f*uv.getY(b/3)+k*uv.getY(d/3);
     const off=4*(Math.floor((v-Math.floor(v))*tex.height)*tex.width+Math.floor((u-Math.floor(u))*tex.width));
     red=tex.data[off];green=tex.data[off+1];blue=tex.data[off+2];
     if(mesh.material.transparent||mesh.material.alphaTest)alpha=tex.data[off+3];
    }
    alpha*=mesh.material.opacity;
    if(!alpha||alpha<255*mesh.material.alphaTest)continue;
    depth[p]=dist;
    const lit=normals?(1-f-k)*normals[a]+f*normals[b]+k*normals[d]:light;
    pixels[4*p]=lit*color.r*red+magenta;pixels[4*p+1]=lit*color.g*green+cyan*.78;pixels[4*p+2]=lit*color.b*blue+cyan+magenta*.64;pixels[4*p+3]=alpha;
   }
  }
 }
 ctx.putImageData(cache.image,0,0);
}

// The three music channels share the same skeleton, with different resting
// arm positions. Rebuild a complete pose from a seekable audio event.
const localZ=new Vector3(0,0,1);
export function poseFigurine(b,side,p){
 const lean=-p[0],flow=-p[2];
 const set=(name,x,y,z)=>b[name].rotation.set(x,y,z,'ZYX');
 b.Pelvis.position.set(0,1.032,0);
 set('Spine',-.035,.3*lean,.43*lean);
 set('Chest',.025,.37*lean,.57*lean);
 set('Head',-.04,-.22+.22*side-p[1],-.36*lean-.54*p[1]);
 set('Silk',.015,flow*1.4,.79*flow);
 for(const [j,key] of ['R','L'].entries()){
  const s=2*j-1,k=3+3*j;
  const reach=[[1.30,1.86],[1.97,1.97],[1.88,1.18]][side][j]-s*p[k];
  const lift=.14*Math.max(0,reach-.94);
  set(key+'Clavicle',0,-s*.05,s*lift);
  set(key+'Arm',-.09,.06*s,s*(reach-lift-.223));
  set(key+'Forearm',-.19,0,s*Math.max(.12,.38-s*p[k+1]*.64));
  // The cap bridges the horizontal collar to the tilted upper-arm ring.
  // Match the bind axes in Performer.correctives, including forearm twist.
  if(b[key+'Shoulder']&&b[key+'Elbow']){
   const turn=a=>new Quaternion().setFromAxisAngle(localZ,s*a);
   const sleeve=b[key+'Arm'].quaternion.clone().multiply(turn(.26));
   b[key+'Shoulder'].quaternion.copy(turn(Math.PI/2)).slerp(sleeve,.5).multiply(turn(-.9));
   b[key+'Elbow'].quaternion.identity().slerp(b[key+'Forearm'].quaternion,.5);
  }
  const wrist=Math.max(-.68,Math.min(.68,-p[k+2]-.14*s));
  set(key+'Hand',-.07+.08*flow,.61*s+.12*p[k+1],wrist);
  for(let d=0;d<5;d++)for(let q=0;q<3;q++){
   const curl=Math.max(.045,.09+.034*d+.16*s*wrist+.05*flow);
   const spread=d===4?.31:(1.5-d)*(.065+.019*Math.cos(reach));
   set(key+'Digit'+d+'_'+q,q?0:spread,0,-s*curl*[.8,1.15,.62][q]);
  }
  const open=(side===2?j===1:j===0);
  const swing=open?.35+.16*side+.94*Math.abs(p[9+j*2])+.48*s*flow:0;
  const bend=open?.16+Math.abs(p[10+j*2]):0;
  set(key+'Thigh',open?-.15:0,0,s*swing);
  set(key+'Shin',bend,0,-s*bend*.45);
  set(key+'Boot',open?.15-bend:0,0,open?-p[10+j*2]:0);
 }
 // Solve after rotating the leg to avoid cumulative drift on repeated seeks.
 const foot=side===2?b.RToe:b.LToe;
 foot.updateWorldMatrix(true,false);
 const m=foot.matrixWorld.elements;
 b.Pelvis.position.x=(side===2?-.111:.111)-m[12];
 b.Pelvis.position.y-=m[13];
}

export async function loadModel3D(bytes,signal){
 signal?.throwIfAborted();
 inspect(bytes);
 const manager=new LoadingManager();
 manager.setURLModifier(url=>{check(url.startsWith('blob:'));return url;});
 const {scene:root,animations}=await new GLTFLoader(manager).parseAsync(bytes,'');
 const joints=Object.create(null);
 root.traverse(o=>{if(o.isBone)joints[o.name]=o;});
 const scene=new Scene(),camera=new OrthographicCamera(),mixer=new AnimationMixer(root);
 const light=new DirectionalLight(0xfff6ee,2.2),meshes=[];
 light.position.set(3,4,5);
 scene.add(root,light,new HemisphereLight(0xffffff,0x868ba3,1.6));
 const edges=[new DirectionalLight(0x19ccff,6),new DirectionalLight(0xff2399,6)];
 let gpu=null,cpu=null,cache={},failed=false,disposed=false,current=-1,action=null;
 function releaseGPU(){
  if(!gpu)return;
  gpu.dispose();gpu.forceContextLoss();gpu=null;
 }
 function disposeModel3D(){
  if(disposed)return;
  disposed=true;mixer.stopAllAction();mixer.uncacheRoot(root);
  const textures=new Set();
  root.traverse(node=>{
   node.geometry?.dispose();node.skeleton?.dispose();
   if(node.material){
    for(const item of Object.values(node.material))if(item?.isTexture)textures.add(item);
    node.material.dispose();
   }
  });
  for(const map of textures){map.dispose();map.image?.close?.();}
  releaseGPU();cpu=null;cache={};
 }
 try{
  signal?.throwIfAborted();
  root.traverse(node=>{if(node.isMesh){node.frustumCulled=false;meshes.push(node);}});
  // Multiple outfits use one skeleton and mixer. Re-select on every draw,
  // including when seeking backwards or sharing the actor between lanes.
  const wardrobe=meshes.filter(m=>Number.isInteger(m.material.userData.ensembleLook));
  const looks=new Set(wardrobe.map(m=>m.material.userData.ensembleLook));
  let previousLook=-1;
  const offsets=[];
  // Alternate takes affect only the shared upper-body bones. Sample by
  // absolute song time so export, seeking and playback give the same pose.
  const takes=animations.filter(a=>a.name.startsWith('Phrase-')).map(a=>({
   duration:a.duration,
   bones:a.tracks.filter(k=>k.name.endsWith('.quaternion')).map(k=>({
    joint:joints[k.name.split('.')[0]],sample:k.createInterpolant()
   }))
  }));
  const targetRotation=new Quaternion();
  function phrase(beat,santa){
   if(takes.length!==2)return;
   const cycle=Math.floor(beat/8),local=beat-cycle*8;
   const order=santa?[0,1,2,0,2,1]:[0,2,1,2,0,1];
   const choice=order[(cycle%6+6)%6];
   if(!choice)return;
   const take=takes[choice-1],at=local*take.duration/8;
   // Zero slope at both edges of each two-beat blend.
   const w=.5-.5*Math.cos(Math.PI*Math.min(1,local/2,(8-local)/2));
   for(const {joint,sample} of take.bones){
    if(!joint)continue;
    offsets.push([joint,joint.quaternion.clone()]);
    targetRotation.fromArray(sample.evaluate(at));
    joint.quaternion.slerp(targetRotation,w);
   }
  }
  // Recompute the roll helpers from the final blended pose. A helper from
  // the previous take would pull the skin away from the moving upper arm.
  const axisZ=new Vector3(0,0,1),sleeve=new Quaternion(),roll=new Quaternion();
  function alignSleeve(prefix,santa){
   const sign=prefix==='L'?1:-1;
   const shoulder=joints[prefix+'Shoulder'],elbow=joints[prefix+'Elbow'];
   const arm=joints[prefix+'Arm'],forearm=joints[prefix+'Forearm'];
   if(!shoulder||!elbow||!arm||!forearm)return;
   offsets.push([shoulder,shoulder.quaternion.clone()],[elbow,elbow.quaternion.clone()]);
   elbow.quaternion.identity().slerp(forearm.quaternion,.5);
   if(santa){
    shoulder.quaternion.identity().slerp(arm.quaternion,.5);
   }else{
    // The deltoid cross-section is tilted by 0.9 rad in the rest mesh.
    sleeve.copy(arm.quaternion).multiply(roll.setFromAxisAngle(axisZ,sign*.26));
    shoulder.quaternion.setFromAxisAngle(axisZ,sign*Math.PI/2)
     .slerp(sleeve,.5).multiply(roll.setFromAxisAngle(axisZ,-sign*.9));
   }
  }
  function offset(bone,x,y,z){
   if(!bone)return;
   offsets.push([bone,bone.quaternion.clone()]);
   bone.rotateX(x);bone.rotateY(y);bone.rotateZ(z);
  }
  function gesture(time,fan,look){
   const phase=time*(fan?Math.PI/3.2:Math.PI*2/1.16);
   const turn=Math.sin(time*.91+look*2.3);
   offset(joints.Head,.045*Math.sin(phase*2+look),.22*turn,.035*Math.cos(phase+look));
   for(const side of ['L','R']){
    const sign=side==='L'?1:-1;
    const swing=sign*Math.cos(phase);
    if(fan){
     const wave=Math.sin(phase*4+look+sign);
     const low=(look%3===1&&sign<0)||(look%3===2&&sign>0);
     if(low&&joints[side+'Arm']&&joints[side+'Forearm']){
      // Rest one arm while the other waves. Keep an independent wrist arc.
      for(const [part,x,z] of [['Clavicle',0,.045],['Arm',-.26+.1*wave,.19],
                                ['Forearm',-.73+.28*wave,.13]]){
       const b=joints[side+part];
       if(!b)continue;
       offsets.push([b,b.quaternion.clone()]);
       b.rotation.set(x,0,sign*z);
      }
     }
     offset(joints[side+'Hand'],.16*wave,sign*.19*turn,.13*Math.sin(phase*6+look));
    }else{
     offset(joints[side+'Arm'],(.036*look-.09)*swing,0,sign*.025*turn);
     offset(joints[side+'Forearm'],-.046*look+.055*turn,0,0);
    }
   }
  }
  // Bind pose alone misses outstretched hands and travelling steps.
  // Frame a clip once, independently of initial seek, aspect and camera yaw.
  root.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(root,true),center=bounds.getCenter(new Vector3());
  const size=bounds.getSize(new Vector3()),clipBounds=new Map();
  let extent=Math.max(size.x,size.y,size.z);
  const count=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  function fitClip(clip,duration){
   let box=clipBounds.get(clip);
   if(!box){
    box=new Box3();
    const pose=new Box3();
    // Limit first-use skinning cost for dense models. Sample both ends,
    // stopping just before the loop wraps back to frame zero.
    const steps=Math.min(48,Math.max(3,Math.floor(720000/count)-1),Math.max(1,Math.ceil(duration*24)));
    for(let i=0;i<=steps;i++){
     mixer.setTime(duration*Math.min(i/steps,1-1e-7));
     root.updateMatrixWorld(true);
     box.union(pose.setFromObject(root,true));
    }
    clipBounds.set(clip,box);
   }
   box.getSize(size);
   extent=Math.max(size.x,size.y,size.z);
   check(Number.isFinite(extent)&&extent>0);
   box.getCenter(center);
  }
  check(meshes.length&&Number.isFinite(extent)&&extent>0);
  function drawModel3D(c,ww,hh,a,time,s,makeCanvas){
   if(disposed)throw Error('3D-модель выгружена');
   // Mixer caches unchanged samples. Undo procedural changes before seeking
   // even when drawing two people at the exact same clip time.
   for(let i=offsets.length-1;i>=0;i--){const [bone,q]=offsets[i];bone.quaternion.copy(q);}
   offsets.length=0;
   if(wardrobe.length){
    const look=looks.has(a.look)?a.look:0;
    if(look!==previousLook){
     for(const m of wardrobe)m.visible=m.material.userData.ensembleLook===look;
     previousLook=look;
    }
   }
   const clip=a.clip??0;
   if(current!==clip){
    const anim=animations[clip];
    if(!anim&&(animations.length||clip!==0))throw Error('Анимация отсутствует в GLB');
    mixer.stopAllAction();
    action=anim?mixer.clipAction(anim).reset().play():null;
    if(anim)fitClip(clip,anim.duration);
    current=clip;
   }
   if(action){
    const duration=action.getClip().duration;
    mixer.setTime(a.performance==='winter'?0:duration>0?((time*(a.speed??1)+(a.start??0))%duration+duration)%duration:0);
   }
   // Restore offsets before every seek. The winter coat stays at frame zero.
   if(a.performance==='winter'){
    // Minimum-jerk glances interleaved with long resting poses.
    const glance=(at,len,delay=0)=>{
     const f=(((time-delay)%37+37)%37-at)/len;
     if(f<=0||f>=1)return 0;
     const x=Math.min(1,Math.min(f,1-f)*2.6);
     return x*x*x*(10+x*(6*x-15));
    };
    const yaw=d=>.26*glance(1.3,3.6,d)-.17*glance(18.6,4,d)+.09*glance(32,2.4,d);
    const turn=yaw(0),up=-.17*glance(9.5,3.9)-.08*glance(19.2,3)-.12*glance(27,3);
    offset(joints.Neck,up*.27,turn*.27,0);
    offset(joints.Head,up*.73,turn*.73,-turn*.09);
    if(joints.Nape)offset(joints.Nape,-up*.78,-turn*.81+.28*(yaw(.2)-turn),turn*.08);
    if(joints.Tassel)offset(joints.Tassel,0,0,.21*(yaw(.17)-turn));
   }else if(a.performance==='santa'||a.performance==='dancer'){
    // Blend upper-body accents over the anchored leg track without switching rigs.
    const beat=time*(a.performance==='santa'?1.44:1.55),phase=beat*Math.PI;
    phrase(beat,a.performance==='santa');
    const section=beat/8,part=Math.floor(section),u=section-part;
    const blend=.5-.5*Math.cos(Math.PI*u);
    const accent=(i,n)=>.5+.5*Math.cos(i*2.399+n*4.27);
    const weight=n=>accent(part,n)*(1-blend)+accent(part+1,n)*blend;
    offset(joints.Chest,.052*Math.sin(phase*2)*weight(0),.17*Math.sin(phase)*weight(1),.06*Math.cos(phase)*weight(2));
    offset(joints.Head,-.085*Math.sin(phase*2-.39),-.13*Math.sin(phase)*weight(1),0);
    for(const side of [-1,1]){
     const id=side<0?'L':'R',lift=weight(side*3)*Math.sin(phase*.5+side);
     offset(joints[id+'Clavicle'],0,0,side*.048*lift);
     offset(joints[id+'Arm'],.125*lift,0,side*.17*lift);
     offset(joints[id+'Hand'],0,.13*Math.sin(phase-.42)*weight(side),0);
     alignSleeve(id,a.performance==='santa');
    }
   }
   if(wardrobe.length&&a.ensemble)gesture(time,a.ensemble==='fan',previousLook);
   if(a.pose&&root.userData.filmFigurine===['mid','bass','high'][a.figurine]){
    poseFigurine(joints,a.figurine,a.pose);
   }
   const angle=(a.yaw??0)*Math.PI/180;
   const span=a.stageHeight?a.stageHeight/(2*hh):Math.max(size.y/hh,(Math.abs(Math.cos(angle))*size.x+Math.abs(Math.sin(angle))*size.z)/ww)*.56;
   camera.left=-span*ww;camera.right=span*ww;camera.top=span*hh;camera.bottom=-span*hh;
   camera.near=extent*.01;camera.far=extent*10;
   const target=a.stageHeight?new Vector3(0,a.focusY??a.stageHeight*.5,0):center;
   camera.position.set(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(4*extent).add(target);
   const neon=a.neonRim===true;
   if(neon!==!!edges[0].parent){
    if(neon)scene.add(...edges);
    else scene.remove(...edges);
   }
   if(neon)for(let i=0;i<2;i++){
    const yaw=angle+(i?1:-1)*1.96;
    edges[i].position.set(Math.sin(yaw),.28,Math.cos(yaw));
   }
   camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   scene.updateMatrixWorld(true);
   const matrix=c.getTransform(),max=s.adaptiveTier===2?480:2048;
   const factor=Math.min(max/Math.max(ww,hh),Math.hypot(matrix.a,matrix.b));
   const w=Math.max(1,Math.round(ww*factor)),h=Math.max(1,Math.round(hh*factor));
   let surface;
   if(!meshGPUEnabled())releaseGPU();
   else if(!failed){
    try{
     if(!gpu)gpu=new WebGLRenderer({canvas:makeCanvas(c,w,h),alpha:true,antialias:true});
     if(gpu.getContext().isContextLost())throw Error('WebGL context lost');
     if(gpu.domElement.width!==w||gpu.domElement.height!==h)gpu.setSize(w,h,false);
     gpu.render(scene,camera);surface=gpu.domElement;
    }catch{failed=true;releaseGPU();}
   }
   if(!surface){
    if(!cpu)cpu=makeCanvas(c,w,h);
    if(cpu.width!==w||cpu.height!==h){cpu.width=w;cpu.height=h;}
    software(cpu,meshes,camera,w,h,cache,makeCanvas,neon,a.softLight===true);surface=cpu;
   }
   c.drawImage(surface,-ww/2,-hh/2,ww,hh);
  }
  // Offline bone samples, in metres as viewed from behind. Decode only
  // bounded tracks for the two prop anchors. Interpolate across the loop.
  const tracks=root.userData.contacts;
  let contact=null;
  if(Array.isArray(tracks)&&tracks.length===2&&tracks.every(row=>Array.isArray(row)&&
     row.length===360&&row.every(x=>Number.isFinite(x)&&Math.abs(x)<4))){
   contact=(time,side,axis=0)=>{
    const row=tracks[side<0?0:1],f=((time%6+6)%6)*30,i=Math.floor(f);
    const a=row[(2*i+axis)%360],b=row[(2*i+2+axis)%360];
    return a+(b-a)*(f-i);
   };
  }
  const steps=root.userData.steps;
  let foot=null;
  if(Array.isArray(steps)&&steps.length===640&&steps.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)){
   foot=(time,i)=>{
    const f=((time*1.55%16+16)%16)*20;
    const a=Math.floor(f)%320,b=(a+1)%320;
    return {x:(i?1:-1)*(.219-.108*steps[2*a+i]-.108*(f-Math.floor(f))*(steps[2*b+i]-steps[2*a+i])),
     lift:.108*(steps[2*a+i]+(f-Math.floor(f))*(steps[2*b+i]-steps[2*a+i]))};
   };
  }
  // Sample the actual glove, toe, hip and head tracks in model metres.
  // Keep particle emission deterministic after a seek, including t < 0.
  function track(path,count,width){
   const period=animations[0]?.duration;
   if(!(period>0&&Array.isArray(path)&&path.length===count&&
     path.every(row=>Array.isArray(row)&&row.length===width&&row.every(n=>Number.isFinite(n)&&Math.abs(n)<3))))return null;
   return (time,index)=>{
    const f=((time%period+period)%period)*count/period;
    const i=Math.floor(f),a=path[i%count],b=path[(i+1)%count];
    const at=k=>a[k]+(b[k]-a[k])*(f-i);
    return {x:at(index*2),y:at(index*2+1)};
   };
  }
  const ballet=track(root.userData.ballet,576,10);
  const controls=track(root.userData.controls,384,4);
  const profilePoint=track(root.userData.profilePoints,384,4);
  return {drawModel3D,disposeModel3D,clipCount:animations.length,contact,foot,ballet,controls,profilePoint};
 }catch(error){disposeModel3D();throw error;}
}
