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
export function drawCandidateFrame(ctx,pages,patch,pose,face=null){
 ctx.clearRect(0,0,CELL_W,CELL_H);
 ctx.drawImage(pages[pose.page],pose.sx,pose.sy,CELL_W,CELL_H,0,0,CELL_W,CELL_H);
 if(face){drawCandidateExpression(ctx,face,pose);return;}
 if(pose.state){
  ctx.clearRect(pose.eyeX,pose.eyeY,TILE,TILE);
  ctx.drawImage(patch,pose.patchX,pose.patchY+(pose.state-1)*256,TILE,TILE,pose.eyeX,pose.eyeY,TILE,TILE);
 }
}

 // Independent, restrained expressions; no audio-driven mouth motion.
export function candidateExpression(time,seed=17){
 if(!Number.isFinite(time)||time<0)return 0;
 const q=time+((seed>>>0)%97)*.137,period=17,phase=q-period*Math.floor(q/period);
 for(const [start,duration,state] of [[1.2,3.1,1],[8.4,2.8,2],[13.5,2,1]]){
  const x=(phase-start)/duration;
  if(x>0&&x<1&&Math.min(x/.26,(1-x)/.26,1)>.55)return state;
 }
 return 0;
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
