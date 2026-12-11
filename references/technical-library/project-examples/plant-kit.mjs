// Anchored plant skeletons. Geometry only; caller supplies material and view.
export const plantModes=Object.freeze(['grass','reed','wheat','fern','branch','crown','leaf','petal','bud','vine','ivy','tendril']);
const finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,pt=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>finite(v,-100,100));
export function plantGeometry(mode,{root=[0,0],length=1,wind=0,time=0,growth=1,seed=0}={}){
 if(!plantModes.includes(mode)||!pt(root)||!finite(length,.001,100)||!finite(wind,-1,1)||!finite(time,-1e6,1e6)||!finite(growth,0,1)||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6)throw RangeError('plant');
 const paths=[],organs=[],L=length*growth,phase=time*1.7+seed*.618;
 const path=(id,start,angles,seg)=>{const points=[start.slice()];for(const a of angles){const [x,y]=points.at(-1);points.push([x+Math.sin(a)*seg,y-Math.cos(a)*seg]);}const q={id,points};paths.push(q);return q;};
 const blade=(id,start,a,len,width,kind)=>{const tip=[start[0]+Math.sin(a)*len,start[1]-Math.cos(a)*len],mx=(start[0]+tip[0])/2,my=(start[1]+tip[1])/2,dx=Math.cos(a)*width,dy=Math.sin(a)*width;organs.push({id,kind,points:[start.slice(),[mx+dx,my+dy],tip,[mx-dx,my-dy]]});};
 const sway=i=>wind*.35*(i/8)*Math.sin(phase-i*.27),n=8;
 const stem=path('stem',root,Array.from({length:n},(_,i)=>sway(i)+(mode==='vine'||mode==='ivy'?Math.sin(i*.8+seed)*.48:mode==='tendril'?i*.38:0)),L/n);
 const q=stem.points,tip=q.at(-1),branch=(i,a,len,id)=>path(id,q[i],[a,a+.1*wind,a+.15*wind],len/3);
 if(mode==='grass')for(let i=0;i<3;i++)path('blade'+i,root,Array.from({length:6},(_,j)=>(i-1)*.25+sway(j)),L*(.65+.12*i)/6);
 if(mode==='reed'||mode==='wheat'){for(let i=2;i<7;i+=2)blade('leaf'+i,q[i],i%4?-.85:.85,L*.27,L*.035,'leaf');for(let i=0;i<6;i++)blade('head'+i,q[7],(i-2.5)*.19,L*(mode==='reed'?.21:.13),L*(mode==='reed'?.018:.035),'seed');}
 if(mode==='fern')for(let i=1;i<8;i++)for(const side of [-1,1])blade('frond'+i+':'+side,q[i],side*1.1,L*.35*(1-i/10),L*.045,'leaf');
 if(mode==='branch'||mode==='crown')for(let i=3;i<8;i+=2)for(const side of [-1,1]){const b=branch(i,side*.8,L*.30,'branch'+i+':'+side);if(mode==='crown')for(let k=1;k<4;k++)blade('leaf'+i+':'+side+':'+k,b.points[k],side*(.3+k*.4),L*.14,L*.065,'leaf');}
 if(mode==='leaf')blade('leaf',q[3],.6,L*.6,L*.16,'leaf');
 if(mode==='petal'||mode==='bud')for(let i=0;i<5;i++)blade('petal'+i,tip,(i-2)*(mode==='bud'?.20:.63),L*(mode==='bud'?.18:.27),L*.08,'petal');
 if(mode==='vine'||mode==='ivy')for(let i=1;i<8;i++)blade('leaf'+i,q[i],(i%2?1:-1)*1.1,L*.18,L*(mode==='ivy'?.09:.045),'leaf');
 return {paths,organs};
}
