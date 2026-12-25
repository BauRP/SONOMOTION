import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/57-lantern-lake-'+n+'.webp';
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<8)r.data[i]=0;return sharp(r.data,{raw:r.info}).png().toBuffer();}
await sharp(src('exec-bff96c0e-9224-4f68-a212-32ad3617a717.png')).resize({width:1600}).webp({quality:94,effort:5}).toFile(out('bg'));
await sharp(src('exec-4cf2b47f-6b25-4026-b685-7cd885402626.png')).resize({height:1440}).webp({quality:94,effort:5}).toFile(out('portrait'));
const a=await alpha('exec-557c7670-958a-4c3c-8e9a-d2ed4f740b86.png');await sharp(a).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('lake-optics'));
const lights=await alpha('exec-aae3abc8-a1fb-4d4f-a609-0ae582c223f2.png'),{width,height}=await sharp(lights).metadata(),cell=256,composite=[];
for(let i=0;i<8;i++){
 const col=i%4,row=Math.floor(i/4),left=Math.floor(col*width/4),top=Math.floor(row*height/2),right=Math.floor((col+1)*width/4),bottom=Math.floor((row+1)*height/2);
 const img=await sharp(lights).extract({left,top,width:right-left,height:bottom-top}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 // Trim strictly by alpha, without warping the lantern's frame; preserve the raft.
 let minX=img.info.width,minY=img.info.height,maxX=0,maxY=0;
 for(let y=0;y<img.info.height;y++)for(let x=0;x<img.info.width;x++){const a=(y*img.info.width+x)*4;if(img.data[a+3]>20){minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);}}
 const b=await sharp(img.data,{raw:img.info}).extract({left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1}).resize(244,244,{fit:'contain',background:'#00000000',position:'bottom'}).png().toBuffer();
 composite.push({input:b,left:col*cell+6,top:row*cell+6});
}
await sharp({create:{width:cell*4,height:cell*2,channels:4,background:'#00000000'}}).composite(composite).webp({quality:94,alphaQuality:100,effort:5}).toFile(out('lights'));
