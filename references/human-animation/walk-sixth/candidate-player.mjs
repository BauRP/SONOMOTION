// Isolated candidate playback. No production scene or catalog changes.
const COUNT=96,CELL_W=160,CELL_H=260,TILE=16;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function prepareCandidate(meta){
 if(meta?.schema!==3||meta.period!==1.12||meta.floor!==247||!Number.isFinite(meta.scale)||meta.scale<=0||!Number.isFinite(meta.rootTravel)||meta.rootTravel<=0||meta.markers?.length!==COUNT||meta.frames?.length!==COUNT)throw Error('Invalid sixth walk metadata');
 if(meta.size?.join()!=='960,1040'||meta.cell?.join()!=='160,260'||meta.patchAtlas?.size?.join()!=='96,512'||meta.patchAtlas?.operation!=='replace')throw Error('Invalid candidate atlas');
 const frames=meta.markers.map((m,i)=>{
  const p=m.blinkPatch,f=meta.frames[i];
  if(m.frame!==i||f.frame!==i||m.page!==Math.floor(i/24)||m.cell!==i%24||!Number.isFinite(m.rootTravel)||m.rootTravel<0||m.rootTravel>=meta.rootTravel||(i>0&&m.rootTravel<=meta.markers[i-1].rootTravel))throw Error('Invalid frame order');
  if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x+TILE>CELL_W||p.y+TILE>CELL_H||p.width!==TILE||p.height!==TILE)throw Error('Invalid eye patch');
  if(f.bottom!==246)throw Error('Invalid floor');
  return Object.freeze({index:i,page:m.page,sx:m.cell%6*CELL_W,sy:Math.floor(m.cell/6)*CELL_H,travel:m.rootTravel*meta.scale,eyeX:p.x,eyeY:p.y,patchX:i%6*TILE,patchY:Math.floor(i/6)*TILE});
 });
 if(frames[0].travel!==0)throw Error('Missing start');
 return Object.freeze({frames:Object.freeze(frames),period:meta.period,travel:meta.rootTravel*meta.scale,floor:meta.floor});
}
function hash(n,seed){let x=(Math.imul(n|0,0x9e3779b1)^seed)|0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296;}
// One brief blink per independently varied 3.6 s window, never linked to steps.
export function candidateBlink(time,seed=17){
 if(!Number.isFinite(time))return 0;
 const window=Math.floor(time/3.6),start=window*3.6+.60+hash(window,seed)*1.9,u=time-start;
 if(u<0||u>=.235)return 0;
 if(u<.085)return smooth(u/.085);
 if(u<.115)return 1;
 return 1-smooth((u-.115)/.12);
}
export function candidatePose(model,time,seed=17){
 if(!Number.isFinite(time)||time<0||time>1e9)throw Error('Invalid playback time');
 const cycles=time/model.period,cycle=Math.floor(cycles),phase=cycles-cycle;
 const index=Math.min(COUNT-1,Math.floor(phase*COUNT+1e-9)),f=model.frames[index],blink=candidateBlink(time,seed);
 // Use the same sampled root and raster pose, never continuous root with held
 // artwork: this keeps planted shoes fixed between sampled positions.
 const distance=cycle*model.travel+f.travel;
 return {...f,cycle,phase,distance,blink,state:blink<.25?0:blink<.75?1:2};
}
export function validateImages(pages,patch){
 if(pages?.length!==4||pages.some(im=>im?.width!==960||im?.height!==1040)||patch?.width!==96||patch?.height!==512)throw Error('Candidate image size mismatch');
}
// Scratch is owned by the caller and reused. No pixel reads, allocations,
// image decode or complex skeletal calculation per displayed frame.
export function drawCandidateFrame(ctx,pages,patch,pose,face=null,mixer=null){
 ctx.clearRect(0,0,CELL_W,CELL_H);
 ctx.drawImage(pages[pose.page],pose.sx,pose.sy,CELL_W,CELL_H,0,0,CELL_W,CELL_H);
 if(mixer){mixer.draw(ctx,pages,pose);return;}
 if(face){drawCandidateExpression(ctx,face,pose);return;}
 if(pose.state){
  ctx.clearRect(pose.eyeX,pose.eyeY,TILE,TILE);
  ctx.drawImage(patch,pose.patchX,pose.patchY+(pose.state-1)*256,TILE,TILE,pose.eyeX,pose.eyeY,TILE,TILE);
 }
}

// Independent facial events with continuous easing, unrelated to the music.
export function candidateExpressionBlend(time,seed=17){
 if(!Number.isFinite(time)||time<0)return {state:0,weight:0};
 const q=time+((seed>>>0)%97)*.137,phase=q-17*Math.floor(q/17);
 for(const [start,duration,state] of [[1.2,3.1,1],[8.4,2.8,2],[13.5,2,1]]){
  const x=(phase-start)/duration;
  if(x>0&&x<1)return {state,weight:smooth(Math.min(x/.26,(1-x)/.26))};
 }
 return {state:0,weight:0};
}
// Sparse, independently seeded gaze events. No link to gait or audio.
export function candidateGaze(time,seed=17){
 if(!Number.isFinite(time)||time<0)return 0;
 const q=time+((seed>>>0)%89)*.173,phase=q-23*Math.floor(q/23);
 for(const [start,duration,look] of [[.8,1.4,-.66],[5.4,1.8,.78],[11.1,1.1,-.52],[16.2,2.1,.64],[20.4,1.2,-.42]]){
  const x=(phase-start)/duration;
  if(x>0&&x<1)return look*smooth(Math.min(x/.22,(1-x)/.29));
 }
 return 0;
}
export function candidateExpression(time,seed=17){
 const e=candidateExpressionBlend(time,seed);return e.weight>.55?e.state:0;
}
export function prepareCandidateExpression(model,meta,image){
 if(meta?.schema!==1||meta.size?.join()!=='144,4096'||meta.tile?.join()!=='24,32'||meta.locations?.length!==96||image?.width!==144||image?.height!==4096)throw Error('Invalid expression atlas');
 const locations=meta.locations.map((p,i)=>{
  const f=model.frames[i];
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||p[0]<0||p[1]<0||p[0]+24>160||p[1]+32>260||f.eyeX<p[0]||f.eyeY<p[1]||f.eyeX+16>p[0]+24||f.eyeY+16>p[1]+32)throw Error('Invalid expression location');
  return Object.freeze(p.slice());
 });
 return Object.freeze({image,locations:Object.freeze(locations)});
}
export function drawCandidateExpression(ctx,face,pose){
 const expr=pose.expression??0,state=expr*3+pose.state;
 if(!Number.isInteger(expr)||expr<0||expr>2||!Number.isInteger(pose.state)||pose.state<0||pose.state>2)throw Error('Invalid face state');
 if(!state)return;
 const [x,y]=face.locations[pose.index],sx=pose.index%6*24,sy=(Math.floor(pose.index/6)+(state-1)*16)*32;
 ctx.clearRect(x,y,24,32);
 ctx.drawImage(face.image,sx,sy,24,32,x,y,24,32);
}

// The authored eye lies inside this local face tile window. Refuse
// ambiguous/transparent art instead of smearing the face silhouette.
export function candidateGazeSafe(pixels){
 if(pixels?.length!==24*32*4)return false;
 let dark=0,light=0;
 for(let y=8;y<=15;y++)for(let x=8;x<=16;x++){
  const i=(y*24+x)*4;if(pixels[i+3]!==255)return false;
  const v=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  if(v<120)dark++;if(v>180)light++;
 }
 return dark>=3&&light>=3;
}
// Warp only a bounded, fully opaque eye interior. The surrounding skin,
// alpha, lip, brow and frame boundary are preserved exactly.
export function applyCandidateGaze(pixels,amount,scratch){
 if(!Number.isFinite(amount)||!amount||scratch?.length!==24*32*4||scratch===pixels||!candidateGazeSafe(pixels))return false;
 const shift=clamp(amount,-.8,.8);scratch.set(pixels);
 for(let y=9;y<15;y++)for(let x=9;x<16;x++){
  const w=smooth(Math.min(x-8,16-x)/2)*smooth(Math.min(y-8,15-y)/2);
  const u=clamp(x-shift*w,8,16),a=Math.floor(u),b=Math.min(16,a+1),f=u-a,i=(y*24+x)*4;
  for(let c=0;c<3;c++)pixels[i+c]=Math.round(scratch[(y*24+a)*4+c]*(1-f)+scratch[(y*24+b)*4+c]*f);
 }
 return true;
}

// Local RGB interpolation retains original silhouette alpha. Lazy tile cache
// is bounded to 864 x 24 x 32 x 4 bytes; the output and scratch are reused.
export function createCandidateFaceMixer(face,work){
 const ctx=work.getContext('2d',{willReadFrequently:true});
 if(work.width!==24||work.height!==32||!ctx?.getImageData||!ctx?.putImageData||!ctx?.createImageData)throw Error('Invalid face mixer');
 const output=ctx.createImageData(24,32),gazeScratch=new Uint8ClampedArray(24*32*4),tiles=new Array(96*9),base=new Array(96);
 function capture(image,sx,sy){
  ctx.clearRect(0,0,24,32);ctx.drawImage(image,sx,sy,24,32,0,0,24,32);
  return ctx.getImageData(0,0,24,32).data;
 }
 return Object.freeze({
  draw(target,pages,pose){
   const expr=pose.expression??0,w=clamp(pose.expressionWeight??(expr?1:0),0,1),blink=clamp(pose.blink??pose.state/2,0,1)*2;
   if(!Number.isInteger(expr)||expr<0||expr>2||!Number.isFinite(w)||!Number.isFinite(blink))throw Error('Invalid face blend');
   const gaze=clamp(Number.isFinite(pose.gaze)?pose.gaze:0,-.8,.8)*(1-smooth(blink/2));
   if(w===0&&blink===0&&!gaze)return;
   const index=pose.index,[x,y]=face.locations[index],lo=Math.floor(blink),hi=Math.min(2,lo+1),b=blink-lo;
   const get=state=>{
    if(!state)return base[index]??(base[index]=capture(pages[pose.page],pose.sx+x,pose.sy+y));
    const key=index*9+state;
    return tiles[key]??(tiles[key]=capture(face.image,index%6*24,(Math.floor(index/6)+(state-1)*16)*32));
   };
   const a=get(lo),z=b?get(hi):a,c=expr&&w?get(expr*3+lo):a,d=expr&&w&&b?get(expr*3+hi):c;
   blendCandidateFace(a,z,c,d,b,w,output.data);
   if(gaze)applyCandidateGaze(output.data,gaze,gazeScratch);
   ctx.putImageData(output,0,0);
   target.clearRect(x,y,24,32);target.drawImage(work,x,y);
  }
 });
}
export function blendCandidateFace(a,b,c,d,blink,expression,out){
 const u=1-blink,v=1-expression;
 for(let i=0;i<out.length;i+=4){
  out[i+3]=a[i+3];
  for(let k=0;k<3;k++)out[i+k]=Math.round((a[i+k]*u+b[i+k]*blink)*v+(c[i+k]*u+d[i+k]*blink)*expression);
 }
}
