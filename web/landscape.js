// Keep terrain coordinates identical for the artwork, moving layers and spectrum.
// Extend the sky and ground at tall aspect ratios without cropping the sides.
export function terrain(c,w,h,img,sky,ground){
 const H=Math.min(h,w*.9),top=(h-H)*.46;
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 c.fillStyle=ground;c.fillRect(0,.5*h,w,.5*h);
 c.save();c.translate(0,top);
 if(img)c.drawImage(img,0,0,w,H);
 if(top>0)for(const [a,b,color] of [[0,H*.15,sky],[H,H*.918,ground]]){
  const fade=c.createLinearGradient(0,a,0,b);
  fade.addColorStop(0,color);fade.addColorStop(1,color+'00');
  c.fillStyle=fade;c.fillRect(0,a,w,b-a);
 }
 return H;
}
export function heading(c,w,h,m,caption,color,y=.115){
 const size=Math.min(.065*w,.077*h);
 caption(c,m,'title',{x:.5*w,y:y*h,w:.84*w,h:1.16*size,size},[{color,weight:'600'}]);
}
export function light(c,x,y,r,color,intensity){
 if(r<=0||intensity<=0)return;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(.35,color+'66');g.addColorStop(1,color+'00');
 const alpha=c.globalAlpha;c.globalAlpha=alpha*Math.min(1,intensity);
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=alpha;
}
export function ridge(points,u){
 const p=u*(points.length-1),i=Math.min(points.length-2,Math.floor(p));
 return points[i]+(p-i)*(points[i+1]-points[i]);
}
// Refract only the clipped water surface. Use source pixels from the original
// texture so that random seeks never accumulate displacement.
export function ripples(c,bg,w,h,t,near,far,strength){
 if(!bg)return;
 const rows=Math.ceil((far-near)*h/2.5),dy=(far-near)/rows;
 for(let i=0;i<rows;i++){
  const z=i/rows,y=near+dy*i;
  const dx=w*strength*z*(Math.sin(88*z-3*t)+.46*Math.cos(189*z+2*t));
  c.drawImage(bg,0,y*bg.height,bg.width,dy*bg.height,dx,y*h,w,dy*h+.7);
 }
}
