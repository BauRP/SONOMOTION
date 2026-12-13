import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
function inspect(tsv){
 const lines=tsv.trimEnd().split(/\r?\n/),h=lines.findIndex(x=>x.startsWith("Frame\tTime\t")),cols=lines[h]?.split("\t").filter(Boolean);if(h<0||cols.length!==65||!lines.includes("NO_OF_FRAMES\t6000")||!lines.includes("FREQUENCY\t100"))throw Error("Header");
 const names=[];for(let i=2;i<cols.length;i+=3){let n=cols[i].slice(0,-2);if(cols[i]!==n+" X"||cols[i+1]!==n+" Y"||cols[i+2]!==n+" Z")throw Error("Marker columns");names.push(n)}
 const required=["hand_top","hand_left","hand_right",...["thumb","index","middle","ring","little"].flatMap(n=>[n+"_tip",n+"_middle"])],idx=required.map(n=>names.indexOf(n));if(idx.some(i=>i<0))throw Error("Missing hand marker");
 const ranges=Object.fromEntries(["thumb","index","middle","ring","little"].map(n=>[n,[Infinity,-Infinity]]));let full=0,usable=0,gaps=0,degenerate=0,segments=[],first=null,checks=0;
 for(let i=h+1;i<lines.length;i++){let c=lines[i].split("\t");if(c.at(-1)==="")c.pop();const frame=i-h;if(c.length!==65||Number(c[0])!==frame||Math.abs(Number(c[1])-(frame-1)/100)>1e-7)throw Error("Frame/time "+frame);checks+=3;
 const xyz=c.slice(2).map(x=>x.trim()&&Number.isFinite(Number(x))?Number(x):null);if(xyz.every(x=>x!==null))full++;
 const points=Object.fromEntries(required.map((n,j)=>[n,xyz.slice(idx[j]*3,idx[j]*3+3)]));let valid=Object.values(points).every(p=>p.every(x=>x!==null));
 if(valid){const sub=(a,b)=>a.map((x,j)=>x-b[j]),a=sub(points.hand_right,points.hand_left),b=sub(points.hand_left,points.hand_top),cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];valid=Math.hypot(...a)>1e-8&&Math.hypot(...cross)>1e-8;if(!valid)degenerate++;if(valid){for(const n of Object.keys(ranges)){let tip=points[n+"_tip"],mid=points[n+"_middle"];if(Math.hypot(...sub(tip,mid))<=1e-8){valid=false;degenerate++;break}}}if(valid){for(const n of Object.keys(ranges)){let d=Math.hypot(...sub(points[n+"_tip"],points.hand_top));ranges[n][0]=Math.min(ranges[n][0],d);ranges[n][1]=Math.max(ranges[n][1],d);checks+=2}}}
 if(valid){usable++;if(first===null)first=frame}else{gaps++;if(first!==null){segments.push([first,frame-1]);first=null}}
 }
 if(first!==null)segments.push([first,lines.length-h-1]);if(usable+gaps!==6000||!Object.values(ranges).every(r=>r[1]-r[0]>1))throw Error("Invalid coverage");return {frames:6000,fullyFiniteFrames:full,usableHandFrames:usable,gapFrames:gaps,degenerateFrames:degenerate,segments,ranges,checks};
}
const b=readFileSync(new URL('hand-markers-original-6000.tsv',import.meta.url));const m=JSON.parse(readFileSync(new URL('full-capture.json',import.meta.url),'utf8'));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.gitBlob);assert.deepEqual(inspect(b.toString('utf8')),m.stats);console.log('D05 full hand PASS',m.stats.usableHandFrames);
