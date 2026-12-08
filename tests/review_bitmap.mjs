// Native Skia records Canvas sources as drawing commands. In browser Canvas
// drawImage samples a bitmap. Snapshot each source after its last mutation
// once; this preserves all pixels and avoids replaying a scene per water tile.
import assert from 'node:assert/strict';
export function installBitmapCanvasSources(Canvas,Image){
 const proto=Object.getPrototypeOf(new Canvas(1,1).getContext('2d'));
 const cache=new WeakMap(),originals=new Map();
 let snapshots=0,hits=0;
 function invalidate(canvas){if(canvas)cache.delete(canvas);}
 function replace(name,fn){const original=proto[name];if(typeof original!=='function')return;originals.set(name,original);proto[name]=fn(original);}
 for(const name of ['clearRect','fillRect','strokeRect','fill','stroke','fillText','strokeText','putImageData','drawCanvas','reset'])replace(name,original=>function(...args){invalidate(this.canvas);return original.apply(this,args);});
 replace('drawImage',original=>function(source,...args){
  if(source instanceof Canvas&&source.width>0&&source.height>0){
   let entry=cache.get(source);
   if(!entry||entry.width!==source.width||entry.height!==source.height){
    const image=new Image();image.src=source.toBufferSync('png');if(!image.complete)throw Error('Native bitmap snapshot did not decode');
    entry={width:source.width,height:source.height,image};cache.set(source,entry);snapshots++;
   }else hits++;
   source=entry.image;
  }
  invalidate(this.canvas);return original.call(this,source,...args);
 });
 // Assigning width/height also resets the canvas, even if size is unchanged.
 const sizes=new Map();for(const name of ['width','height']){const d=Object.getOwnPropertyDescriptor(Canvas.prototype,name);if(d?.set&&d.configurable){sizes.set(name,d);Object.defineProperty(Canvas.prototype,name,{...d,set(value){invalidate(this);return d.set.call(this,value);}});}}
 return {stats:()=>({snapshots,hits}),restore(){for(const [name,original] of originals)proto[name]=original;for(const [name,d] of sizes)Object.defineProperty(Canvas.prototype,name,d);}};
}
// Review the actual packaged assets, including newly added stock layers.
// Existing specialized loaders retain their stricter geometry checks.
export async function loadMissingReviewImages(base,preset,images,loadImage,cache=new Map()){
 for(const name of preset.assets||[]){
  if(!/\.(png|webp|jpe?g|ico)$/i.test(name)||(Object.hasOwn(images,name)&&images[name]))continue;
  const key=JSON.stringify([preset.id,preset._revision,name]);let im=cache.get(key);
  if(!im){
   const r=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name.split('/').map(encodeURIComponent).join('/')+'?rev='+encodeURIComponent(preset._revision),{signal:AbortSignal.timeout(60000)});assert(r.ok,preset.id+' missing packaged review image '+name);
   im=await loadImage(Buffer.from(await r.arrayBuffer()));assert(im.width>0&&im.height>0,preset.id+' invalid review image '+name);cache.set(key,im);
  }
  images[name]=im;
 }
 return images;
}
