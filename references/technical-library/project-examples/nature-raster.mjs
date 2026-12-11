// Original reference-only software raster, no dependencies.
import {flameGeometry,sparksGeometry,vaporGeometry,waterSurface} from './environment-geometry.mjs';
import {fogDensity,plantMotion} from './physical-motion.mjs';
import {plasma,shadow,sky} from './atmosphere-and-motion.mjs';
import {trailGeometry} from './motion-geometry.mjs';
export const modes={F07:['candle','torch','campfire','gas','jet','ring','edge'],F09:['weld','friction','bounce','fountain','sparkler','trail'],F12:['filament','sphere','core','portal','dome','field'],F13:['wick','cloud','ring','stage','pipe','cup','breath'],F14:['ground','forest','water','mountain','smog','gaps'],F17:['cirrus','cumulus','storm','gap','shadow','dawn','dusk','aurora'],F19:['drop','ripple','cross','lake','surf','foam','wake'],F28:['contact','window','spot','leaves','fan'],F33:['comet','stroke','ribbon','doubleHelix','afterglow','headlights'],F45:['grass','branch','leaf','bud','root','vein']};
const sat=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0)),rgb=(r,g,b)=>[sat(r),sat(g),sat(b)];
export function renderNature(group,mode,w,h,{time=0,seed=0,mask,depth=1,emitter}={}){
 if(!modes[group]?.includes(mode)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144||!Number.isFinite(time)||!Number.isFinite(seed)||!Number.isFinite(depth)||depth<0)throw RangeError('invalid reference input');
 if(mask!=null&&mask.length!==w*h)throw RangeError('mask size');
 if((group==='F14'&&['forest','gaps'].includes(mode)||group==='F28'&&['spot','fan'].includes(mode))&&!mask)throw RangeError('scene mask required');
 if(group==='F33'&&typeof emitter!=='function')throw TypeError('emitter required');
 const out=new Uint8ClampedArray(w*h*4);
 const pixel=(x,y,c,a=1)=>{if(x<0||y<0||x>=w||y>=h||!Number.isFinite(a)||a<=0)return;const k=(y*w+x)*4,sa=sat(a),da=out[k+3]/255,oa=sa+da*(1-sa);if(Math.round(oa*255)===0)return;for(let j=0;j<3;j++)out[k+j]=255*(sat(c[j])*sa+out[k+j]/255*da*(1-sa))/oa;out[k+3]=Math.round(255*oa);};
 const disc=(x,y,r,c,a,soft=true)=>{if(![x,y,r,a].every(Number.isFinite)||r<=0||a<=0)return;const px=x*(w-1),py=y*(h-1),pr=Math.max(.8,r*Math.min(w,h));for(let iy=Math.max(0,Math.floor(py-pr));iy<=Math.min(h-1,Math.ceil(py+pr));iy++)for(let ix=Math.max(0,Math.floor(px-pr));ix<=Math.min(w-1,Math.ceil(px+pr));ix++){const d=Math.hypot(ix-px,iy-py)/pr;if(d<=1)pixel(ix,iy,c,a*(soft?(1-d*d)**2:1));}};
 const line=(x,y,X,Y,c,a=1,r=.002)=>{if(![x,y,X,Y,a,r].every(Number.isFinite))return;const n=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((X-x)*w,(Y-y)*h))));for(let i=0;i<=n;i++)disc(x+(X-x)*i/n,y+(Y-y)*i/n,r,c,a,false);};
 const field=fn=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/Math.max(1,w-1),v=y/Math.max(1,h-1),[c,a]=fn(u,v,mask?sat(mask[y*w+x]):1);pixel(x,y,c,a);}};
 const fire=rgb(1,.5,.12),ice=rgb(.65,.88,1),white=rgb(1,1,1),green=rgb(.19,.73,.3);
 if(group==='F07'){
  for(const p of flameGeometry(mode,time,72)){const x=mode==='edge'?p.x:mode==='jet'?.05+p.x:.5+p.x,y=mode==='ring'?.5+p.y:mode==='jet'?.5+p.y:.9+p.y,c=p.blue?rgb(.22,.48+.4*p.heat,1):rgb(1,.15+.75*p.heat,.025+.35*p.heat);disc(x,y,p.radius,c,p.alpha);}
 }else if(group==='F09'){
  for(const p of sparksGeometry(mode,time,72)){const x=.5+p.x*.55,y=.48+p.y*.55;line(x,y,.5+p.tail[0]*.55,.48+p.tail[1]*.55,fire,p.alpha,p.radius);disc(x,y,p.radius,white,p.alpha);}
 }else if(group==='F12'){
  field((x,y)=>{const a=plasma(mode,x,y,time,seed);return [rgb(.35+.5*a,.22+.6*a,1),a];});
 }else if(group==='F13'){
  for(const p of vaporGeometry(mode,time,72)){disc(.4+p.x*.7,.86+p.y*.85,p.radius,p.color==='violet'?rgb(.62,.34,.88):rgb(.79,.84,.9),p.alpha);}
 }else if(group==='F14'){
  field((x,y,m)=>[ice,fogDensity(mode,x,1-y,time,{depth:depth*(.25+.75*y),mask:m})]);
 }else if(group==='F17'){
  field((x,y)=>{const q=sky(mode,x,y,time,seed);if(q.color)return [q.color,q.alpha??1];if(mode==='shadow')return [rgb(.12,.16,.23),q.alpha];return [mode==='storm'?rgb(.21,.25,.32):rgb(.73*(q.light??1),.83*(q.light??1),.95*(q.light??1)),q.density];});
 }else if(group==='F19'){
  field((x,y)=>{const X=(x-.5)*2,Y=(y-.5)*2,p=waterSurface(mode,X,Y,time),dx=waterSurface(mode,X+.004,Y,time).height-p.height,dy=waterSurface(mode,X,Y+.004,time).height-p.height,shade=sat(.45+dx*60-dy*40+p.height*2),f=sat(p.foam);return [rgb(.05+.3*shade+.65*f,.22+.48*shade+.3*f,.4+.45*shade+.15*f),1];});
 }else if(group==='F28'){
  field((x,y,m)=>[rgb(.03,.04,.08),shadow(mode,x,y,time,m)]);
 }else if(group==='F33'){
  for(const lane of trailGeometry(mode,time,emitter,64))for(let i=lane.length-1;i>0;i--){const a=lane[i],b=lane[i-1];line(a.x,a.y,b.x,b.y,ice,(a.alpha+b.alpha)*.5,(a.width+b.width)*.25);}
 }else{
  if(mode==='vein')field((x,y)=>[green,plantMotion('vein',time,y,seed).intensity*Math.exp(-Math.abs(x-.5)*32)]);
  else if(mode==='leaf'||mode==='bud'){let prev=null;for(let i=0;i<=64;i++){const p=plantMotion(mode,time,i/64,seed),q=[.5+p[0],.48+p[1]];if(prev)line(...prev,...q,green,.9,.007);prev=q;}}
  else for(let j=0;j<(mode==='grass'?9:1);j++){let prev=null;for(let i=0;i<=64;i++){const p=plantMotion(mode,time,i/64,seed+j),q=[(mode==='grass'?.1+j*.1:.5)+p[0]*.5,(mode==='root'?.16:.87)+p[1]*.7];if(prev)line(...prev,...q,green,.9,.006);prev=q;}}
 }
 return out;
}
