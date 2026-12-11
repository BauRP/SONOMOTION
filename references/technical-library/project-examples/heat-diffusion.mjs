// Explicit 2-D heat diffusion; insulating boundaries.
// alpha = diffusivity * dt / dx^2; stable for alpha in [0, 1/4].
export function heatStep(input,width,height,alpha){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>1048576||input.length!==width*height||!Number.isFinite(alpha)||alpha<0||alpha>.25)throw new RangeError('invalid heat grid or diffusion coefficient');
 const out=new Float64Array(input.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,v=input[i];
  if(!Number.isFinite(v))throw new TypeError('nonfinite temperature');
  const l=input[x?i-1:i],r=input[x+1<width?i+1:i],u=input[y?i-width:i],d=input[y+1<height?i+width:i];
  out[i]=(1-4*alpha)*v+alpha*l+alpha*r+alpha*u+alpha*d;
 }
 return out;
}
