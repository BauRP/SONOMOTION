// Original SONOMOTION reference geometry, no dependencies or runtime imports.
import {deform as surfaceDeform,endless} from './atmosphere-and-motion.mjs';
import {deform as formDeform,volume,mergedDrops} from './flow-and-forms.mjs';
export const geometryModes=Object.freeze({
 F36:Object.freeze(['bend','twist','stretch','pulse','wave','invert','merge']),
 F37:Object.freeze(['tunnel','grid','corridor','frames','zoom','mirrors']),
 F85:Object.freeze(['torus','sphere','polyhedron','wireframe','lattice','honeycomb','tunnel','funnel','doubleHelix','knot','mobius','mergedDrops']),
 F86:Object.freeze(['pulse','vibrate','oscillate','rotate','precess','twist','bend','compress','stretch','sway','bounce','fragment','merge','dissolve','assemble'])
});
const clamp=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x);
const finite=(x,limit=1e4)=>Number.isFinite(x)&&Math.abs(x)<=limit;
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x,16));
const count=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const mode=(g,m)=>{if(!geometryModes[g]?.includes(m))throw RangeError('geometry mode');};
const time=t=>{if(!finite(t,1e6)||t<0)throw RangeError('absolute time');};
const points=p=>{if(!Array.isArray(p)||!count(p.length,1,4096)||!Array.from(p).every(point))throw RangeError('source points');};
function result(vertices,edges,alpha){return {vertices,edges,alpha};}
function gridEdges(rows,cols){const e=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;if(x+1<cols)e.push([i,i+1]);if(y+1<rows)e.push([i,i+cols]);}return e;}
export function deformGrid(m,source,rows,cols,t,amount=.2){
 mode('F36',m);time(t);if(m==='merge')throw RangeError('use mergedContour');points(source);
 if(!count(rows,1,64)||!count(cols,1,64)||rows*cols!==source.length||!finite(amount, .8)||amount<0)throw RangeError('grid inputs');
 return result(source.map(p=>surfaceDeform(m,p,t,amount)),gridEdges(rows,cols),source.map(()=>1));
}
// Marching squares via two triangles per cell: explicit planar zero-isocontours.
// Adjacent cells use the same samples and diagonal; no inferred 3D mesh.
export function mergedContour(group,t,resolution=32){
 mode(group,group==='F36'?'merge':'mergedDrops');time(t);if(!['F36','F85'].includes(group)||!count(resolution,4,96))throw RangeError('contour inputs');
 const n=resolution+1,field=[],xy=[],separation=.25+1.25*(1-clamp(t));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[-1.5+3*x/resolution,-1.5+3*y/resolution,0];xy.push(p);field.push(mergedDrops(...p,separation,group==='F36'?.35:.55));}
 const vertices=[],edges=[],alpha=[];
 function triangle(a,b,c){const ids=[a,b,c,a],cross=[];for(let j=0;j<3;j++){const u=ids[j],v=ids[j+1],f=field[u],g=field[v];if((f<0)===(g<0))continue;const k=f/(f-g);cross.push(xy[u].map((x,i)=>x+(xy[v][i]-x)*k));}if(cross.length===2&&cross.some((p,i)=>p.some((v,j)=>v!==cross[1-i][j]))){const k=vertices.length;vertices.push(...cross);edges.push([k,k+1]);alpha.push(1,1);}}
 for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++){const a=y*n+x,b=a+1,c=a+n,d=c+1;triangle(a,b,d);triangle(a,d,c);}
 return result(vertices,edges,alpha);
}
// Cyclic depth layers fade to zero at the wrap, instead of connecting distant layers.
export function endlessGeometry(m,t,layers=12,samples=24){
 mode('F37',m);time(t);if(!count(layers,2,32)||!count(samples,4,96))throw RangeError('layer counts');
 const v=[],e=[],a=[],speed=m==='zoom'?.25:.2;
 for(let j=0;j<layers;j++){const u=j/layers,phase=fract(u-t*speed),fade=Math.min(1,phase*8,(1-phase)*8),start=v.length;
  for(let i=0;i<=samples;i++){
   let p,connect=i>0;
   if(m==='frames'){
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],s=.1/(.1+phase);
    let side=0;while(side<3&&i>Math.floor((side+1)*samples/4))side++;
    const lo=Math.floor(side*samples/4),hi=Math.floor((side+1)*samples/4),k=(i-lo)/(hi-lo);
    p=[s*(corners[side][0]+(corners[side+1][0]-corners[side][0])*k),s*(corners[side][1]+(corners[side+1][1]-corners[side][1])*k),phase];
   }else if(m==='corridor'){
    const left=Math.floor((samples+1)/2),right=samples+1-left,s=.1/(.1+phase),j=i<left?i:i-left,n=i<left?left:right;
    p=[i<left?-s:s,s*(j/(n-1)-.5),phase];if(i===left)connect=false;
   }else{const q=endless(m,t,u,i/samples);p=Array.isArray(q)?q:[q.x,q.y,q.depth];}
   v.push(p);a.push(fade);if(connect)e.push([start+i-1,start+i]);
  }
 }
 return result(v,e,a);
}
// Parametric wire samples: explicit independent lines for wireframe/helix;
// no artificial diagonals between cube edges or separate strands.
export function volumeGeometry(m,steps=24,rings=12){
 mode('F85',m);if(m==='mergedDrops')throw RangeError('use mergedContour');if(!count(steps,4,64)||!count(rings,2,32))throw RangeError('volume counts');
 const v=[],e=[],a=[];
 const path=(n,at)=>{const start=v.length;for(let i=0;i<=n;i++){v.push(at(i/n));a.push(1);if(i)e.push([start+i-1,start+i]);}};
 if(m==='wireframe'||m==='lattice'){const n=m==='wireframe'?12:9;for(let k=0;k<n;k++)path(steps,t=>volume(m,(k+.5)/n,t));}
 else if(m==='doubleHelix'){for(const strand of [.25,.75])path(steps,t=>volume(m,t,strand));}
 else if(m==='knot'){path(steps,t=>volume(m,t,.5));}
 else if(m==='honeycomb'){
  const n=Math.max(6,steps);
  for(let k=0;k<=rings;k++)path(n,t=>{const i=Math.round(t*n);let side=0;while(side<5&&i>Math.floor((side+1)*n/6))side++;const lo=Math.floor(side*n/6),hi=Math.floor((side+1)*n/6);return volume(m,(side+(i-lo)/(hi-lo))/6,k/rings);});
  for(let k=0;k<6;k++)path(rings,t=>volume(m,k/6,t));
 }
 else{for(let k=0;k<=rings;k++)path(steps,t=>volume(m,t,k/rings));for(let k=0;k<steps;k++)path(rings,t=>volume(m,k/steps,t));}
 return result(v,e,a);
}
export function animateForm(m,source,t,{amount=.3,target}={}){
 mode('F86',m);time(t);points(source);if(!finite(amount,.8)||amount<0)throw RangeError('amount');
 if(['merge','assemble'].includes(m)){points(target);if(target.length!==source.length)throw RangeError('target count');}
 const vertices=[],alpha=[];
 for(let i=0;i<source.length;i++){const q=formDeform(m,source[i],t,amount,target?.[i],i);vertices.push(q.slice(0,3));alpha.push(m==='dissolve'?q[3]:1);}
 return result(vertices,[],alpha);
}
