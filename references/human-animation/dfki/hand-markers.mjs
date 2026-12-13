// Offline reference: QTM marker coordinates, not runtime animation.
export function parseHandMarkers(tsv){
 const lines=tsv.trimEnd().split(/\r?\n/),header=lines.shift().split('\t').filter(Boolean);
 if(header.length!==65||header[0]!=='Frame'||header[1]!=='Time')throw Error('QTM columns');
 const markers=[];for(let k=2;k<header.length;k+=3){const name=header[k].slice(0,-2);if(header[k]!==name+' X'||header[k+1]!==name+' Y'||header[k+2]!==name+' Z')throw Error('QTM marker columns');markers.push(name);}
 const frames=lines.map((line,i)=>{const cells=line.split('\t');if(cells.at(-1)==='')cells.pop();if(cells.length!==65||cells.some(x=>!x.trim()||!Number.isFinite(Number(x))))throw Error('QTM sample '+i);const v=cells.map(Number);if(i&&(v[0]!==Number(lines[i-1].split('\t',1)[0])+1||Math.abs(v[1]-Number(lines[i-1].split('\t')[1])-.01)>1e-6))throw Error('QTM time '+i);return {frame:v[0],time:v[1],xyz:new Float64Array(v.slice(2))};});
 if(!frames.length)throw Error('empty QTM data');return {markers,frames};
}
export function handLocalPoints(record,index){
 const f=record.frames[index];if(!f)throw Error('frame index');const point=name=>{const k=record.markers.indexOf(name)*3;if(k<0)throw Error('missing marker '+name);return Array.from(f.xyz.subarray(k,k+3));},sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),unit=v=>{const n=Math.hypot(...v);if(n<1e-8)throw Error('degenerate hand basis');return v.map(x=>x/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const origin=point('hand_top'),x=unit(sub(point('hand_right'),point('hand_left'))),z=unit(cross(x,sub(point('hand_left'),origin))),y=cross(z,x);return Object.fromEntries(record.markers.slice(0,13).map(name=>{const p=sub(point(name),origin);return [name,[dot(p,x),dot(p,y),dot(p,z)]];}));
}
export function verifyHandMarkers(tsv){
 const r=parseHandMarkers(tsv);if(r.frames.length!==600||r.markers.length!==21||r.frames[0].frame!==1||r.frames.at(-1).frame!==600)throw Error('unexpected clip');let checks=0;const fingers=['thumb','index','middle','ring','little'],ranges=Object.fromEntries(fingers.map(n=>[n,[Infinity,-Infinity]]));for(let i=0;i<r.frames.length;i++){const p=handLocalPoints(r,i);for(const n of fingers){const a=p[n+'_tip'],b=p[n+'_middle'];if(!a||!b||!a.every(Number.isFinite)||!b.every(Number.isFinite))throw Error('finger');const length=Math.hypot(...a.map((v,j)=>v-b[j]));if(!(length>0))throw Error('collapsed finger');const d=Math.hypot(...a);ranges[n][0]=Math.min(ranges[n][0],d);ranges[n][1]=Math.max(ranges[n][1],d);checks+=3;}}for(const n of fingers){if(!(ranges[n][1]-ranges[n][0]>1))throw Error('static finger '+n);checks++;}return {frames:r.frames.length,markers:r.markers.length,checks,ranges};
}
