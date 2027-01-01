// Bake the six independent conifers once, not every time the scene opens.
import {Canvas} from 'skia-canvas';
import {writeFileSync} from 'node:fs';
function pine(seed){
 const sprite=new Canvas(496,1024),g=sprite.getContext('2d');
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
 g.lineCap='round';
 function stroke(x,y,a,b,r){
  g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
 }
 g.strokeStyle='#182520';
 for(let i=0;i<32;i++)stroke(248,i*32+8,248,i*32+44,1+i*.31);
 const colors=['#142722','#1f3129','#152520','#23382f','#263931','#2f4338'];
 for(let i=0;i<149;i++){
  const f=(i+.8)/150,side=i%2?1:-1;
  const y=29+f*930,dx=side*(4+194*f**.67)*(.40+.58*random());
  const bend=(random()*.35+.05)*Math.abs(dx);
  g.strokeStyle=colors[Math.floor(random()*4)];
  let x0=248,y0=y;
  for(let j=1;j<=18;j++){
   const a=j/18,x=248+dx*a,b=y+bend*a-(8+15*f)*a**3;
   stroke(x0,y0,x,b,1.2+4*f*(1-a));x0=x;y0=b;
   const length=(1+random()*(3+30*f**.54))*(1.19-.5*a);
   g.strokeStyle=colors[Math.floor(random()*(side>0?6:4))];
   for(let k=0;k<4;k++){
    const angle=(random()-.6)*2.6;
    stroke(x,b,x+side*Math.cos(angle)*length,b+Math.sin(angle)*length,.65+random()*(1+2.6*f));
   }
  }
 }
 // Flush the cached drawing commands once on deferred canvas implementations.
 g.getImageData(0,0,1,1);
 return sprite;
}

const atlas=new Canvas(496*3,2048),ctx=atlas.getContext('2d');
for(let i=0;i<6;i++)ctx.drawImage(pine(773+i*313),i%3*496,Math.floor(i/3)*1024);
writeFileSync(new URL('../web/valley-firs.webp',import.meta.url),atlas.toBufferSync('webp',{quality:.94}));
