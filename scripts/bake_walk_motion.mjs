import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
// Run from the repository root with skia-canvas installed.
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
mkdirSync('build/walk-bake',{recursive:true});
const E=await import('../web/engine.js'),M=await import('../web/walk_men.js');
const images=Object.fromEntries(await Promise.all([...E.WALK_ART_ASSETS,...M.WALK_MEN_ASSETS].map(async name=>[name,await loadImage('./web/'+name)])));
const c=new Canvas(224,280),ctx=c.getContext('2d');const sizes=[144,96,96,96,96,96,120,120],start=performance.now();
for(let k=0;k<8;k++){
 const n=sizes[k],raw=Buffer.alloc(n*224*280*4),meta=[];
 for(let i=0;i<n;i++){
  const t=k>=6?M.walkMenFrameTime(i,k-6):i*1.12/n;
  if(!E.renderWalkActorArt(ctx,images,k,t,null))throw Error('capture '+k+':'+i);
  const pixels=ctx.getImageData(0,0,224,280).data;raw.set(pixels,i*224*280*4);
  if(k<6){
   const m=E.walkStockMotionStats(ctx,images,k,t);if(m.legs.some(p=>!p.joints))throw Error('rig '+k+':'+i);
   for(const leg of m.legs)for(let q=0;q<2;q++)if(Math.abs(Math.hypot(leg.joints[q+1][0]-leg.joints[q][0],leg.joints[q+1][1]-leg.joints[q][1])-leg.lengths[q])>1e-6)throw Error('stretch');
   meta.push({head:[m.head.shear,m.head.scaleY,m.head.xOffset,m.head.yOffset],ground:m.ground,contacts:m.legs.map(v=>[v.sole[0]+32,v.sole[1]+262-m.ground,+v.stance])});
  }
 }
 writeFileSync('build/walk-bake/'+k+'.rgba',raw);
 writeFileSync('build/walk-bake/'+k+'.json',JSON.stringify(meta));console.log('baked',k,n,'elapsed',Math.round(performance.now()-start));
}
