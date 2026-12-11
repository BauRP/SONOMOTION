// Reference fragment animation on caller-supplied polygons. Not a fracture solver.
export const fractureModes=Object.freeze({F52:Object.freeze(['glass','stone','edge','disassemble','panels','magnet','restore']),F72:Object.freeze(['crack','fault','chip','shard','fragment','collapse','dent','tear','layers','crumble','shed'])});
const modes=new Set(Object.values(fractureModes).flat()),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const validPoint=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(x=>Number.isFinite(x)&&Math.abs(x)<=100);
function rotate(x,y,a){return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}
export function fragmentGeometry(mode,parts,progress,{origin=[0,0],direction=[1,0],strength=1}={}){
 if(!modes.has(mode)||!Array.isArray(parts)||parts.length<1||parts.length>256||!Number.isFinite(progress)||progress<0||progress>1||!Number.isFinite(strength)||strength<0||strength>2||!validPoint(origin)||!validPoint(direction)||Math.hypot(...direction)<1e-8)throw RangeError('fragment inputs');
 const used=new Set(),d=Math.hypot(...direction),dx=direction[0]/d,dy=direction[1]/d,u=smooth(progress);
 return Array.from(parts,(part,i)=>{
  if(!part||typeof part.id!=='string'||!part.id||used.has(part.id)||!Array.isArray(part.polygon)||part.polygon.length<3||part.polygon.length>256||!Array.from(part.polygon).every(validPoint)||!validPoint(part.target??[0,0])||!Number.isFinite(part.depth??0)||Math.abs(part.depth??0)>10)throw RangeError('fragment');
  used.add(part.id);const poly=part.polygon,center=[poly.reduce((a,p)=>a+p[0],0)/poly.length,poly.reduce((a,p)=>a+p[1],0)/poly.length],rx=center[0]-origin[0],ry=center[1]-origin[1],dist=Math.hypot(rx,ry),nx=dist?rx/dist:dx,ny=dist?ry/dist:dy,side=rx*dx+ry*dy>=0?1:-1,k=(i%7+1)/7;
  let x=0,y=0,angle=0,opacity=1,scale=1,depth=part.depth??0;
  switch(mode){
   case 'glass':case 'shard':x=nx*u*(.15+.6*k);y=ny*u*(.15+.6*k);angle=side*u*(.3+2*k);break;
   case 'stone':case 'crack':x=dx*side*u*.05;y=dy*side*u*.05;angle=side*u*.02;break;
   case 'fault':x=dx*side*u*.12;y=dy*side*u*.12+side*u*.1;break;
   case 'edge':case 'crumble':x=nx*u*.16;y=.4*u*u;angle=u*k;scale=1-.65*u;opacity=1-u;break;
   case 'disassemble':case 'restore':case 'magnet':{const target=part.target??[0,0],v=mode==='magnet'?smooth((progress-.15*k)/.85):u;x=(target[0]-center[0])*v;y=(target[1]-center[1])*v;break;}
   case 'panels':case 'fragment':x=nx*u*.5;y=ny*u*.5+.3*u*u;angle=side*u*k;break;
   case 'collapse':y=.65*u*u;x=side*.1*u;angle=side*.8*u;break;
   case 'chip':x=nx*.2*u;y=ny*.2*u+.1*u*u;angle=side*.5*u;scale=1-.3*u;break;
   case 'dent':x=-nx*.08*u;y=-ny*.08*u;scale=1-.18*u;break;
   case 'tear':x=dx*side*u*.22;y=dy*side*u*.22;angle=side*.25*u;break;
   case 'layers':depth+=strength*u*(i+1)*.025;x=nx*u*.04;break;
   case 'shed':x=nx*u*.08;y=.5*u*u;opacity=1-u;break;
  }
  x*=strength;y*=strength;angle*=strength;scale=1+(scale-1)*Math.min(1,strength);opacity=1+(opacity-1)*Math.min(1,strength);
  // Exact identity at zero displacement, rotation and scale.
  const vertices=poly.map(p=>{if(angle===0&&scale===1)return [p[0]+x,p[1]+y];const q=rotate((p[0]-center[0])*scale,(p[1]-center[1])*scale,angle);return [center[0]+x+q[0],center[1]+y+q[1]];});
  return {id:part.id,vertices,edges:vertices.map((_,j)=>[j,(j+1)%vertices.length]),center:[center[0]+x,center[1]+y],angle,scale,opacity,depth};
 });
}
