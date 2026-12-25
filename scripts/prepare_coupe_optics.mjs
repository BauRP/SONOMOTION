import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/59-neon-coupe-'+n+'.webp';
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<6)r.data[i]=0;return await sharp(r.data,{raw:r.info}).png().toBuffer();}
await sharp(src('exec-4a4e3c50-a067-4eba-b776-600b3eb79ee1.png')).resize({width:1600}).webp({quality:93,effort:5}).toFile(out('bg'));
await sharp(src('exec-5b910624-bc03-4a18-b8e8-fb2bd1b56613.png')).resize({width:1440}).webp({quality:92,effort:5}).toFile(out('floor'));
const sun=await alpha('exec-deaac332-45b6-48ac-bd52-598a26b5bd28.png');await sharp(sun).extract({left:96,top:112,width:1044,height:1058}).resize({width:900}).webp({quality:94,alphaQuality:100,effort:5}).toFile(out('sun'));
const art=await alpha('exec-5ddf68de-8ce9-48d0-bdcc-c791a79765d8.png');await sharp(art).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('coupe-optics'));
const raw=await alpha('exec-689daf19-4661-44f6-9b00-08d5d171f043.png'),car=await sharp(raw).extract({left:22,top:186,width:1644,height:651}).png().toBuffer();
await sharp(car).webp({quality:94,alphaQuality:100,effort:5}).toFile(out('hero'));
const rects=[[1003,230,260,89],[1431,228,193,83]];
for(let i=0;i<2;i++){
 const [left,top,width,height]=rects[i],{data,info}=await sharp(car).extract({left,top,width,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const idx=(y*width+x)*4,r=data[idx],g=data[idx+1],b=data[idx+2],a=data[idx+3],edge=Math.min(1,x/4,(width-1-x)/4,y/4,(height-1-y)/4);
  const f=Math.max(0,Math.min(1,(r-Math.max(g,b)*.66-48)/100))*Math.max(0,Math.min(1,(r-78)/120));
  data[idx+3]=Math.round(a*f*edge);
 }
 await sharp(data,{raw:info}).webp({quality:97,alphaQuality:100,effort:5}).toFile(out(i?'lamp2':'lamp'));
}
