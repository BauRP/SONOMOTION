// Original violet tree: independent generated raster layers, absolute-time animation.
const C=x=>Math.max(0,Math.min(1,Number(x)||0)),TAU=Math.PI*2,W=900,H=560;
const mix=(a,b,t)=>a+(b-a)*t,pt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
function rng(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
export const VIOLET_TREE_HISTORY=82,VIOLET_TREE_LEAVES=15;
export function violetTreeEvents(data,t,previous=null){
 if(!data?.n)return [];const off=data.frameOffset??0,end=off+Math.max(0,Math.min(data.n-1,Math.round(t*60)));
 const read=(i,k)=>{const b=i>=off?data:previous;if(!b)return 0;const j=i-(b.frameOffset??0);return j>=0&&j<b.n?C(b.frames[j*b.stride+k]):0;};
 const peak=f=>{const b=read(f,65),o=read(f,69),e=read(f,70),br=b-Math.max(read(f-3,65),read(f-6,65)),or=o-Math.max(read(f-2,69),read(f-4,69)),er=e-Math.max(read(f-2,70),read(f-4,70));return (b>.18&&br>.07||o>.17&&or>.06||e>.25&&er>.09)&&read(f,68)>.012?C(Math.max(.28,b,e,o,br*2.4)):0;};
 const hits=[];for(let f=Math.max(0,end-73);f<=end;f++){const v=peak(f);if(v&&![1,2,3,4].some(k=>peak(f-k)))hits.push({age:(end-f)/60,strength:v});}return hits;
}
export function violetTreePulse(events,d){let v=0;for(const e of events||[]){const a=e.age-d*.99;if(a<=0||a>=.24)continue;v=Math.max(v,C(e.strength)*Math.sin(Math.PI*a/.24)**.7);}return v;}
export function violetTreeLayout(w,h){const tw=Math.min(w*.94,h*1.29),th=tw*H/W,ground=h*(w/h>1.3?.785:.64);return {w,h,ground,treeW:tw,treeH:th,left:(w-tw)/2,top:ground-th*532/H};}
export function violetTreeBands(s){return Array.from({length:128},(_,i)=>{const k=i<64?63-i:i-64,v=C(s.bands?.[k]),g=k<14?2:k<42?3:4.3;return (1-Math.exp(-g*v))/(1-Math.exp(-g));});}
export function violetTreeGraph(){
 const R=rng(794321),edges=[],clusters=[],base=[450,532],add=(a,b,width,start,end,kind)=>edges.push({a,b,width,start,end,kind});
 for(let i=0;i<13;i++){const side=i%2?-1:1,u=Math.floor(i/2)/6,x=450+side*(35+u*228+R()*18),y=532+(R()-.5)*18,m=[450+side*(25+u*75),524-R()*10];add([x,y],m,4+u*2,0,.11,'root');add(m,base,7+u*3,.11,.22,'root');}
 const trunk=[[450,532],[438,489],[449,437],[428,388],[450,344],[461,304]];
 for(let i=1;i<trunk.length;i++)add(trunk[i-1],trunk[i],36-i*4,.22+(i-1)*.093,.22+i*.093,'trunk');
 const fans=[[2,285,306,102,242,12],[3,246,238,46,192,11],[3,350,210,180,108,10],[4,382,168,318,54,9],[5,470,140,470,30,8],[4,560,180,620,68,10],[3,626,242,782,121,12],[2,653,313,842,222,11],[5,542,231,739,254,7]];
 for(const [node,mx,my,bx,by,width] of fans){const a=trunk[node],m=[mx,my],b=[bx,by],d=.22+node*.093,md=mix(d,1,.38),end=mix(d,1,.65);add(a,m,width,d,md,'branch');add(m,b,width*.52,md,end,'branch');
  for(let k=0;k<7;k++){const u=(k+.6)/7,o=pt(m,b,u),delay=mix(md,end,u),side=k%2?-1:1,dx=bx-mx,dy=by-my,n=Math.hypot(dx,dy),len=38+R()*65,tip=[Math.max(27,Math.min(873,o[0]+dx/n*len*.65-side*dy/n*len*.65)),Math.max(22,Math.min(312,o[1]+dy/n*len*.65+side*dx/n*len*.65))],bend=pt(o,tip,.53);bend[0]+=(R()-.5)*13;
   add(o,bend,3.1,delay,mix(delay,1,.48),'twig');add(bend,tip,1.4,mix(delay,1,.48),1,'twig');clusters.push({x:tip[0],y:tip[1],r:25+R()*25,delay:1});}}
 return {edges,clusters};
}
const G=violetTreeGraph();
export function violetTreeLeafPose(i,t){const R=rng(793+i*4321),o=G.clusters[Math.floor(R()*G.clusters.length)],life=5.6+R()*5.3,age=((t+R()*life)%life+life)%life,f=age/life,dx=(R()-.5)*210,spin=(R()-.5)*5;
 return {x:o.x+dx*f+Math.sin(age*(.9+R()*.4)+i)*17,y:mix(o.y,544,f),angle:spin*age+Math.sin(age*2+i)*.8,alpha:Math.min(1,f*13,(1-f)*13)*(.5+R()*.45),size:5+R()*8,type:i%15,flip:.32+.68*Math.abs(Math.cos(age*2+i))};}
function line(g,a,b){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
function rad(g,x,y,r,a,b){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,a);q.addColorStop(1,b);return q;}
const colors=['#351046','#51206d','#713397','#994bc4','#bb70dd','#d291f2','#ecb3f9','#f6cfff'];
export function createVioletTreeRenderer({stageCanvas}){
 const layer=(c,w=W,h=H)=>stageCanvas(c,w,h);let art=null,lit=null,scene=null;
 function make(c){
  const tree=layer(c),g=tree.getContext('2d'),roots=layer(c),rg=roots.getContext('2d'),crown=layer(c),cg=crown.getContext('2d'),water=layer(c,900,220),wg=water.getContext('2d'),sky=layer(c),sg=sky.getContext('2d'),leaves=layer(c,720,48),lg=leaves.getContext('2d'),bars=layer(c,20,160),bg=bars.getContext('2d'),R=rng(49871);
  let a=sg.createLinearGradient(0,0,0,H);a.addColorStop(0,'#030207');a.addColorStop(.62,'#090411');a.addColorStop(1,'#1a0b29');sg.fillStyle=a;sg.fillRect(0,0,W,H);sg.fillStyle=rad(sg,450,530,410,'#54257966','#00000000');sg.fillRect(0,0,W,H);
  for(let i=0;i<100;i++){sg.fillStyle=i%5?'#ad78bd29':'#e7b4f45c';sg.beginPath();sg.arc(R()*W,R()*H*.94,.3+R()*1.3,0,TAU);sg.fill();}
  a=wg.createLinearGradient(0,0,0,220);a.addColorStop(0,'#160b25');a.addColorStop(.2,'#100819');a.addColorStop(1,'#040309');wg.fillStyle=a;wg.fillRect(0,0,900,220);
  for(let i=0;i<800;i++){const y=R()*220,x=R()*900,len=4+R()*(12+y*.31);wg.globalAlpha=.03+R()*.14;wg.strokeStyle=i%3?'#a579c8':'#efb5ff';wg.lineWidth=.3+y*.008;line(wg,[x,y],[x+len,y+(R()-.5)*.8]);}wg.globalAlpha=1;
  g.fillStyle='#110c18';g.beginPath();g.ellipse(450,532,260,17,0,0,TAU);g.fill();g.fillStyle='#2b1734';g.beginPath();g.ellipse(450,529,224,9,0,0,TAU);g.fill();
  for(const e of G.edges){g.lineCap='round';g.strokeStyle='#09070c';g.lineWidth=e.width+3;line(g,e.a,e.b);const a=g.createLinearGradient(e.a[0]-e.width,0,e.a[0]+e.width,0);a.addColorStop(0,'#211329');a.addColorStop(.43,'#47304b');a.addColorStop(1,'#110b1a');g.strokeStyle=a;g.lineWidth=e.width;line(g,e.a,e.b);
   if(e.width>5)for(let k=0;k<5;k++){const dx=(k-2)*e.width*.13;g.strokeStyle=k%2?'#86627b49':'#100817b0';g.lineWidth=.6+e.width*.033;line(g,[e.a[0]+dx,e.a[1]],[e.b[0]+dx*.6,e.b[1]]);}
   rg.strokeStyle='#a34ee965';rg.lineWidth=Math.max(.7,e.width*.095);rg.lineCap='round';line(rg,e.a,e.b);}
  for(const o of G.clusters)for(let k=0;k<20;k++){const a=R()*TAU,rr=Math.sqrt(R())*o.r;cg.fillStyle=colors[Math.floor(R()*4)];cg.beginPath();cg.ellipse(o.x+Math.cos(a)*rr*1.2,o.y+Math.sin(a)*rr*.61,5+R()*12,3+R()*8,R()*.9,0,TAU);cg.fill();}
  for(const o of G.clusters)for(let k=0;k<102;k++){const a=R()*TAU,rr=Math.sqrt(R())*o.r,x=o.x+Math.cos(a)*rr*1.2,y=o.y+Math.sin(a)*rr*.64,r=1.25+R()*3.4;cg.fillStyle=colors[2+Math.floor(R()*6)];cg.beginPath();for(let p=0;p<4;p++){const z=a+p*Math.PI/2,cx=x+Math.cos(z)*r*.55,cy=y+Math.sin(z)*r*.55;cg.moveTo(cx+Math.cos(z)*r*.65,cy+Math.sin(z)*r*.65);cg.ellipse(cx,cy,r*.65,r*.35,z,0,TAU);}cg.fill();if(k%7===0){cg.fillStyle='#f4c5f7';cg.fillRect(x,y,.9,.9);}}
  for(let i=0;i<15;i++){const R=rng(127+i*171),a=8+R()*9,b=4+R()*5;lg.save();lg.translate(i*48+24,24);lg.rotate((R()-.5)*.9);const grad=lg.createLinearGradient(-a,-b,a,b);grad.addColorStop(0,'#f3c1ff');grad.addColorStop(.45,colors[4+i%3]);grad.addColorStop(1,'#68358f');lg.fillStyle=grad;lg.beginPath();lg.moveTo(-a,0);lg.bezierCurveTo(-a*.32,-b*(1+R()),a*.65,-b,a,0);lg.bezierCurveTo(a*.23,b*(1+R()),-a*.65,b,-a,0);lg.fill();lg.strokeStyle='#f7d6fa77';lg.lineWidth=.65;line(lg,[-a*.75,0],[a*.7,0]);lg.restore();}
  a=bg.createLinearGradient(0,0,20,0);a.addColorStop(0,'#bc6bec00');a.addColorStop(.32,'#d99affbb');a.addColorStop(.5,'#fff4ff');a.addColorStop(.68,'#d99affbb');a.addColorStop(1,'#bc6bec00');bg.fillStyle=a;bg.fillRect(0,0,20,160);
  return {tree,roots,crown,water,sky,leaves,bars};
 }
 return function(c,w,h,s,t){
  if(!art){art=make(c);lit=layer(c);}
  const l=violetTreeLayout(w,h),{ground,treeW,treeH,left,top}=l,depth=h-ground,sw=900,sh=Math.max(1,Math.round(sw*h/w));
  if(!scene||scene.height!==sh)scene=layer(c,sw,sh);
  const q=scene.getContext('2d');q.setTransform(sw/w,0,0,sh/h,0,0);q.clearRect(0,0,w,h);q.drawImage(art.sky,0,0,w,ground);
  const a=violetTreeBands(s),bw=w/128,maxH=Math.min(treeH*.37,h*.25);
  q.save();q.globalCompositeOperation='screen';q.fillStyle='#d6a3ec';q.globalAlpha=.55;q.fillRect(0,ground-1,w,1);
  for(let i=0;i<128;i++){const x=(i+.5)*bw,shape=.40+.60*Math.exp(-(((i-63.5)/29)**2)),height=Math.max(.7,maxH*a[i]*shape);q.globalAlpha=.35+.65*a[i];q.drawImage(art.bars,x-bw*.43,ground-height,bw*.86,height);}q.restore();
  const strength=C(Math.max(s.bass||0,s.beat||0,s.onset||0)),events=s.violetTreeEvents??(strength>.15?[{age:.16,strength},{age:.64,strength:strength*.7}]:[]),g=lit.getContext('2d');g.clearRect(0,0,W,H);g.drawImage(art.tree,0,0);g.drawImage(art.roots,0,0);
  if(events.length){g.save();g.globalCompositeOperation='screen';g.lineCap='round';for(let bin=0;bin<4;bin++){let n=0;g.beginPath();for(const b of G.edges)for(let k=0;k<6;k++){const v=violetTreePulse(events,mix(b.start,b.end,(k+.5)/6));if(v<=0||Math.min(3,Math.floor(v*4))!==bin)continue;g.moveTo(...pt(b.a,b.b,k/6));g.lineTo(...pt(b.a,b.b,(k+1)/6));n++;}if(n){g.strokeStyle='#bd62fa';g.lineWidth=5;g.globalAlpha=(bin+1)*.10;g.stroke();g.strokeStyle='#efbdff';g.lineWidth=2;g.globalAlpha=(bin+1)*.23;g.stroke();}}g.restore();}
  g.drawImage(art.crown,0,0);
  if(events.length){g.save();g.globalCompositeOperation='screen';for(const o of G.clusters){const v=violetTreePulse(events,o.delay);if(v<.01)continue;g.globalAlpha=v*.58;g.fillStyle=rad(g,o.x,o.y,o.r*1.5,'#e1a6f6a0','#00000000');g.fillRect(o.x-o.r*1.5,o.y-o.r*1.5,o.r*3,o.r*3);}g.restore();}
  for(let i=0;i<28;i++){const y=i*H/28,dx=Math.sin(t*.85+y*.013)*treeW*.005*Math.pow(Math.max(0,1-y/532),1.6);q.drawImage(lit,0,y,W,H/28,left+dx,top+y/H*treeH,treeW,treeH/28+.35);}
  for(let i=0;i<55;i++){const p=violetTreeLeafPose(i,t),z=p.size*treeW/W;q.save();q.translate(left+p.x/W*treeW,top+p.y/H*treeH);q.rotate(p.angle);q.globalAlpha=p.alpha;q.scale(p.flip,1);q.drawImage(art.leaves,p.type*48,0,48,48,-z,-z,z*2,z*2);q.restore();}
  c.drawImage(scene,0,0,w,h);c.save();c.beginPath();c.rect(0,ground,w,depth);c.clip();c.drawImage(art.water,0,ground,w,depth);
  const gy=ground*sh/h,steps=64;for(let i=0;i<steps;i++){const f=i/steps,sy=Math.max(0,gy-(i+1)*gy/steps),dx=Math.sin(t*2.2+i*.83)*(1+f*9)*w/900+Math.sin(t*1.4+i*1.6)*f*5;c.save();c.globalAlpha=(.63*(1-f)**1.1+.08)*(1-.26*Math.sin(i*2.3+t*3)**2);c.translate(dx,ground+depth*(i+1)/steps);c.scale(1,-1);c.drawImage(scene,0,sy,sw,Math.min(gy/steps*1.02,gy),0,0,w,depth/steps+.6);c.restore();}
  c.globalCompositeOperation='screen';for(let i=0;i<38;i++){const f=(i+.5)/38,y=ground+depth*f,x=w*(.5+.34*Math.sin(i*9.91)),len=w*(.015+.09*f)*(.7+.3*Math.sin(t*1.8+i));c.globalAlpha=.035+.11*(1-f)*C(s.energy);c.strokeStyle='#d7a0ff';c.lineWidth=.6+f*1.2;line(c,[x-len,y],[x+len,y]);}c.restore();
 };
}
