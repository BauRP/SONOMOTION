// Node/Skia test-only raster capture. In skia-canvas 3.0.8, repeated
// getImageData reads after PNG encoding can composite a translucent drawing
// more than once. Exporting a complete raw RGBA snapshot is stable instead.
// Preserve every measured pixel, including the alpha channel.
function bounds(x,y,w,h){
 if(![x,y,w,h].every(Number.isFinite))throw new RangeError('Nonfinite raster bounds');
 x=Math.trunc(x);y=Math.trunc(y);w=Math.trunc(w);h=Math.trunc(h);
 if(w<1||h<1)throw new RangeError('Empty raster region');
 return [x,y,w,h];
}
function pixels(canvas,cw,ch){
 const raw=canvas.toBufferSync('raw',{colorType:'rgba'});
 if(raw.byteLength!==cw*ch*4)throw Error('Unexpected raw RGBA raster length');
 return new Uint8ClampedArray(raw.buffer,raw.byteOffset,raw.byteLength);
}
function region(full,cw,ch,x,y,w,h,copyFull){
 if(x===0&&y===0&&w===cw&&h===ch)return {data:copyFull?full.slice():full,width:w,height:h};
 const data=new Uint8ClampedArray(w*h*4),left=Math.max(0,x),right=Math.min(cw,x+w);
 if(right>left){
  for(let yy=Math.max(0,y);yy<Math.min(ch,y+h);yy++){
   const from=(yy*cw+left)*4,to=((yy-y)*w+left-x)*4;
   data.set(full.subarray(from,from+(right-left)*4),to);
  }
 }
 return {data,width:w,height:h};
}
export function readRaster(ctx,x=0,y=0,w=ctx.canvas.width,h=ctx.canvas.height){
 const canvas=ctx.canvas,cw=canvas.width,ch=canvas.height,rect=bounds(x,y,w,h);
 return region(pixels(canvas,cw,ch),cw,ch,...rect,false);
}
// Explicitly reuse only an unchanged frame; take a new snapshot after drawing.
export function captureRaster(ctx){
 const canvas=ctx.canvas,cw=canvas.width,ch=canvas.height,full=pixels(canvas,cw,ch);
 return (x=0,y=0,w=cw,h=ch)=>region(full,cw,ch,...bounds(x,y,w,h),true);
}

// Full-frame comparisons need lossless pixels, not repeated PNG compression.
export function captureFrame(ctx){const {canvas}=ctx,raw=canvas.toBufferSync('raw',{colorType:'rgba'});if(raw.byteLength!==canvas.width*canvas.height*4)throw Error('Unexpected raw RGBA raster length');return raw;}
