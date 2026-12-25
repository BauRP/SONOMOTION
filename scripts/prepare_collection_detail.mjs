// Original independently generated objects, packed into transparent cells to
// reduce startup decode overhead. Each cell is selected and animated separately.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const dir=resolve(process.argv[2]||'../generated_images'),out=resolve('web');
const S=160;
const sources={
 petals:['exec-014fa48c-9598-44cd-a418-de330cea0681.png',5,4],
 fragments:['exec-4260f129-9554-4b59-8590-bb48ec532b19.png',6,4],
 lanterns:['exec-82622887-f13c-47bd-836b-d764d74e4101.png',4,4],
 dj:['exec-2b684f35-f9d4-4764-9763-915611b8683c.png',6,5,[0,110,216,316,429,567].map(y=>y/567)],
 botany:['exec-aec1458e-357b-46cd-9b1d-128a373dede5.png',5,4],
 // Source artwork coordinates are kept here for reproducible future revisions.
};
async function cut(file,rect){
 const [left,top,width,height]=rect;
 const {data,info}=await sharp(file).extract({left,top,width,height}).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const rgba=Buffer.alloc(width*height*4);let x0=width,y0=height,x1=-1,y1=-1;
 for(let i=0;i<width*height;i++){
  let r=data[i*info.channels],g=data[i*info.channels+1],b=data[i*info.channels+2],max=Math.max(r,b),ex=g-max;
  let a=1-Math.max(0,Math.min(1,(ex-13)/140));
  if(g>110&&ex>65&&g>r*1.45&&g>b*1.45)a=Math.min(a,Math.max(0,(180-ex)/115));
  if(ex>9&&g>r*1.22&&g>b*1.22)g=Math.min(g,max+4);
  if(a<.035)a=0;
  rgba[i*4]=r;rgba[i*4+1]=g;rgba[i*4+2]=b;rgba[i*4+3]=Math.round(a*255);
  if(a>.075){const x=i%width,y=Math.floor(i/width);x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}
 }
 if(x1<x0)throw Error('Empty crop '+file+' '+rect);
 x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(width-1,x1+2);y1=Math.min(height-1,y1+2);
 return sharp(rgba,{raw:{width,height,channels:4}}).extract({left:x0,top:y0,width:x1-x0+1,height:y1-y0+1}).png().toBuffer();
}
async function tiles(name,indices,fileName,columns,bottom=false){
 const [file,nx,ny,edges]=sources[name],path=resolve(dir,file),{width,height}=await sharp(path).metadata();
 const inputs=[];
 for(let i=0;i<indices.length;i++){
  const j=indices[i],c=j%nx,r=Math.floor(j/nx),x=Math.round(c*width/nx),y=Math.round((edges?edges[r]:r/ny)*height);
  const sprite=await cut(path,[x,y,Math.round((c+1)*width/nx)-x,Math.round((edges?edges[r+1]:(r+1)/ny)*height)-y]);
  const {data,info}=await sharp(sprite).resize(S-6,S-6,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
  inputs.push({input:data,left:i%columns*S+Math.round((S-info.width)/2),top:Math.floor(i/columns)*S+(bottom?S-info.height-3:Math.round((S-info.height)/2))});
 }
 await sharp({create:{width:columns*S,height:Math.ceil(indices.length/columns)*S,channels:4,background:'#00000000'}}).composite(inputs).webp({quality:91,alphaQuality:100,effort:5}).toFile(resolve(out,fileName));
}
const range=(a,b)=>Array.from({length:b-a},(_,i)=>a+i);
await tiles('fragments',range(0,24),'51-shattered-world-rocks.webp',6);
await tiles('lanterns',range(0,8),'57-lantern-lake-lights.webp',4,true);
await tiles('lanterns',range(8,16),'60-rain-window-lights.webp',4);
for(const id of ['47-ink-sakura','52-sakura-katana','57-lantern-lake'])await tiles('petals',range(0,10),id+'-petals.webp',5);
await tiles('petals',range(10,15),'61-crimson-rose-petals.webp',5);
await tiles('petals',range(15,20),'61-crimson-rose-leaves.webp',5);
await tiles('botany',range(0,15),'55-ink-samurai-grasses.webp',5,true);
for(const id of ['47-ink-sakura','52-sakura-katana','57-lantern-lake'])await tiles('botany',range(15,20),id+'-sprigs.webp',5,true);
await tiles('dj',range(0,30),'58-dj-deck-controls.webp',6);
const car=resolve(dir,'exec-554a2884-0496-4e40-8d36-e08c1cd587c1.png'),meta=await sharp(car).metadata(),rx=meta.width/900,ry=meta.height/450;
const lamp=await cut(car,[Math.round(808*rx),Math.round(370*ry),Math.round(89*rx),Math.round(28*ry)]);
await sharp(lamp).webp({quality:94,alphaQuality:100}).toFile(resolve(out,'59-neon-coupe-lamp2.webp'));
// Dedicated vertical scene backgrounds: original generated portrait artwork,
// not horizontally stretched/cropped scenery. The runtime preserves aspect.
for(const [id,file] of [
 ['53-moon-mountains','exec-7ba2d09d-9663-4cb9-b122-024232b6c1c2.png'],
 ['57-lantern-lake','exec-ecd85545-3261-41fd-897c-06264bcc6514.png']]){
 await sharp(resolve(dir,file)).resize(900,1600,{fit:'cover',position:'centre'}).webp({quality:87,effort:5}).toFile(resolve(out,id+'-portrait.webp'));
}
