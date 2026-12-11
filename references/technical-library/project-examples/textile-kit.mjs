// Original reference geometry for anchored hair, feathers, cloth and ropes.
import {flexible} from './material-and-flex-motion.mjs';
export const strandModes=Object.freeze(['strand','curl','bang','braid','tail','beard','moustache','mane','fur','feather','wing']);
export const fabricModes=Object.freeze(['flag','banner','sail','curtain','scarf','cape','ribbon','fringe','tassel','cord','rope','chain','cable','net','web']);
const v=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,point=p=>Array.isArray(p)&&p.length===3&&Array.from(p).every(x=>v(x,-100,100));
const cfg={strand:[.32,.3,1,1],curl:[.3,.9,3,1],bang:[.18,.2,1,1],braid:[.5,.2,2,3],tail:[.48,.5,1,5],beard:[.15,.2,1,5],moustache:[.11,.3,2,2],mane:[.42,.5,1,7],fur:[.065,.2,1,12],feather:[.26,.25,1,1],wing:[.55,.5,1,9]};
export function strandGeometry(mode,{root=[0,0,0],size=1,time=0,wind=0,id=0,segments=16}={}){
 if(!strandModes.includes(mode)||!point(root)||!v(size,.001,10)||!v(time,-1e5,1e5)||!v(wind,-1,1)||!Number.isInteger(id)||Math.abs(id)>10000||!Number.isInteger(segments)||segments<2||segments>64)throw RangeError('strand');
 const [len,bend,freq,count]=cfg[mode],paths=[],step=len*size/segments;
 for(let k=0;k<count;k++){const lateral=mode==='braid'?0:(k-(count-1)/2)*size*.012,base=[root[0]+lateral,root[1],root[2]],points=[base],phase=time*1.7+id*.73+k*.5;
 for(let i=0;i<segments;i++){const u=(i+.5)/segments,a=(mode==='moustache'?(k?1:-1)*Math.PI/2:mode==='wing'?(k-(count-1)/2)*.17:0)+bend*Math.sin(u*Math.PI*2*freq+phase)*u+wind*.35*u,b=mode==='braid'?.35*Math.sin(u*12+k*2*Math.PI/3):.12*Math.sin(phase+u*4)*u,[x,y,z]=points.at(-1);points.push([x+step*Math.sin(a)*Math.cos(b),y+step*Math.cos(a)*Math.cos(b),z+step*Math.sin(b)]);}
 paths.push({id:k,points,width:size*(mode==='fur'?.003:mode==='feather'?.035:mode==='wing'?.04:.012)});}
 return {paths};
}
export function fabricGeometry(mode,{root=[0,0,0],size=1,time=0,wind=0,columns=16,rows=12}={}){
 if(!fabricModes.includes(mode)||!point(root)||!v(size,.001,10)||!v(time,-1e5,1e5)||!v(wind,0,1)||![columns,rows].every(x=>Number.isInteger(x)&&x>=3&&x<=48))throw RangeError('fabric');
 const points=[],edges=[],triangles=[],pins=[],linear=['cord','rope','chain','cable'].includes(mode),web=mode==='web',meshRows=linear?1:rows+1,meshCols=web?columns:columns+1;
 const add=(u,w)=>{const q=flexible(mode,u,w,time,wind),p=q.point.slice();if(q.pinned)p[2]=0;points.push(p.map((x,k)=>root[k]+size*x));if(q.pinned)pins.push(points.length-1);};
 if(web){add(0,0);for(let j=1;j<=rows;j++)for(let i=0;i<columns;i++)add(i/columns,j/rows);for(let i=0;i<columns;i++)edges.push([0,1+i]);for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=1+j*columns+i,b=1+j*columns+(i+1)%columns;edges.push([a,b]);if(j+1<rows)edges.push([a,a+columns]);}return {points,edges,triangles,pins};}
 for(let j=0;j<meshRows;j++)for(let i=0;i<meshCols;i++)add(i/columns,linear?0:j/rows);
 for(let j=0;j<meshRows;j++)for(let i=0;i<meshCols;i++){const a=j*meshCols+i;if(i+1<meshCols)edges.push([a,a+1]);if(j+1<meshRows)edges.push([a,a+meshCols]);if(mode!=='net'&&!linear&&i+1<meshCols&&j+1<meshRows)triangles.push([a,a+1,a+meshCols],[a+1,a+meshCols+1,a+meshCols]);}
 return {points,edges,triangles,pins};
}
