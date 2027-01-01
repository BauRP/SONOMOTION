import {pose} from './luminous_stag.js';
const {sin,cos,PI}=Math;
export function paperBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=.125+.75*i/63,y=.866-.055*cos((x-.19)*PI*2.8);
  return {x,y,height:.008+(.052+.14*sin(2*PI*x)**2)*bands[i]};
 });
}
function fold(c,color,points){
 c.beginPath();for(const p of points)c.lineTo(...p);
 c.closePath();c.fillStyle=color;c.fill();
}
// Different tempos and offsets for the two sets of six gestures.
export function herd(t,index){return pose(index?t*.84+3.8:t*1.09);}
export function buck(c,x,y,k,p,small){
 c.save();c.translate(x,y);c.scale(k,k);
 const coat=small?'#bc906f':'#916047',light=small?'#e2b892':'#c18c63';
 fold(c,'#16456723',[[-82,0],[71,-3],[170,12],[45,7]]);
 for(const [i,chain] of p.legs.entries()){
  const widths=[i%2?22:14,10,5,3,4];
  const side=sign=>chain.map(([x,y],j)=>[x+sign*widths[j],y]);
  fold(c,i<2?'#664430':coat,[...side(-1),...side(1).reverse()]);
  const [x,y]=chain[4];
  fold(c,'#47322b',[[x-4,y-9],[x+3,y-8],[x+4,y],[x-9,y]]);
 }
 c.translate(p.shift,0);
 fold(c,coat,[[-78,-144],[-47,-159],[55,-154],[87,-132],[68,-91],[35,-101],[-29,-89],[-68,-97]]);
 fold(c,light,[[-78,-144],[-47,-159],[55,-154],[-10,-118]]);
 fold(c,'#723e282e',[[-68,-97],[-10,-118],[55,-154],[35,-101]]);
 fold(c,'#eee6d3',[[67,-145],[99,-146],[86,-119]]);
 c.translate(-54,-130);c.rotate(p.neck*1.3);
 fold(c,coat,[[-18,28],[-46,-76],[-20,-79],[21,-10]]);
 fold(c,light,[[-18,28],[-46,-76],[-26,-42]]);
 c.translate(-34,-75);c.rotate(p.head);
 c.lineCap='round';c.lineWidth=4;c.strokeStyle='#6b432c';
 for(const d of [-1,1]){
  c.beginPath();c.moveTo(0,-8);c.lineTo(24*d,-37);c.lineTo(31*d,-63);
  c.moveTo(24*d,-37);c.lineTo(44*d,-51);c.moveTo(18*d,-31);c.lineTo(14*d,-51);c.stroke();
  c.save();c.rotate(d*p.ears[(d+1)/2]*.73);
  fold(c,light,[[0,1],[30*d,-19],[19*d,1]]);c.restore();
 }
 fold(c,light,[[-19,-9],[10,-17],[16,4],[-18,23],[-35,15]]);
 fold(c,coat,[[10,-17],[16,4],[-18,23],[-6,1]]);
 fold(c,'#29211e',[[-35,15],[-27,10],[-24,19]]);
 c.fillStyle='#2f2521';c.beginPath();c.arc(-11,-3,3,0,PI*2);c.fill();c.restore();
}
export function paperWinter(c,w,h,s,t,m,img,caption){
 const bg=img['paper-hills.webp'],H=Math.min(h,w*.9),top=(h-H)*.46;
 c.fillStyle='#a7d6e4';c.fillRect(0,0,w,h);
 c.fillStyle='#eef3f8';c.fillRect(0,h*.5,w,h*.5);
 if(bg)c.drawImage(bg,0,top,w,H);
 c.save();c.translate(0,top);
 if(top>0){
  for(const [from,to,color] of [[0,.12*H,"#a7d6e4"],[H,.926*H,"#eef3f8"]]){
   const fade=c.createLinearGradient(0,from,0,to);fade.addColorStop(0,color);fade.addColorStop(1,color+"00");
   c.fillStyle=fade;c.fillRect(0,from,w,to-from);
  }
 }
 const scale=Math.min(w*.00084,H*.00123);
 buck(c,w*.536,H*.724,scale*.74,herd(t,0),true);
 buck(c,w*.701,H*.716,scale,herd(t,1),false);
 const d=.0108*w;
 for(const b of paperBars(s.bands)){
  const x=w*b.x,y=H*b.y,dy=b.height*H;
  fold(c,'#3245561a',[[x,y],[x+d,y],[x+d+dy*.41,y+dy*.16],[x+dy*.41,y+dy*.16]]);
  c.fillStyle='#d5b794';c.fillRect(x,y-dy,d,dy);
  c.fillStyle='#fff0d8';c.fillRect(x,y-dy,d*.52,dy);
  fold(c,'#ac8b70',[[x+d,y-dy],[x+d,y],[x+1.25*d,y-d*.16],[x+1.25*d,y-dy-d*.16]]);
 }
 c.restore();
 const size=Math.min(.068*w,.084*h);
 caption(c,m,'title',{x:.5*w,y:.108*h,w:.84*w,h:1.18*size,size},[{color:'#326175',weight:'600'}]);
}
