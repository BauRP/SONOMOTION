import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/54-silk-echo-'+n+'.webp';
await sharp(src('exec-11649c84-10bf-4aca-a55a-c9e82622778a.png')).resize(1440,810,{fit:'fill'}).webp({quality:90,effort:5}).toFile(out('bg'));
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<7)r.data[i]=0;return await sharp(r.data,{raw:r.info}).png().toBuffer();}
const ribbons=await alpha('exec-ca598cb6-4545-420b-8448-cf1016f8213c.png');
for(let i=0;i<4;i++){
 const left=(i%2)*768,top=Math.floor(i/2)*512,cell=await sharp(ribbons).extract({left,top,width:768,height:512}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let y=0;y<512;y++)for(let x=0;x<768;x++){const f=Math.min(1,Math.min(x,767-x,y,511-y)/24),j=(y*768+x)*4+3;cell.data[j]=Math.round(cell.data[j]*f*f*(3-2*f));}
 await sharp(cell.data,{raw:cell.info}).resize(720,480,{fit:'fill'}).webp({quality:91,alphaQuality:100,effort:5}).toFile(out('ribbon'+(i?i+1:'')));
}
const portrait=await alpha('exec-8baaea49-b84a-4fce-b866-31457b966206.png');
const pr=await sharp(portrait).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let y=0;y<pr.info.height;y++){const f=Math.min(1,(pr.info.height-1-y)/(pr.info.height*.13)),k=f*f*(3-2*f);for(let x=0;x<pr.info.width;x++){const i=(y*pr.info.width+x)*4+3;pr.data[i]=Math.round(pr.data[i]*k);}}
await sharp(pr.data,{raw:pr.info}).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('hero'));
const optics=await alpha('exec-72769690-2d6a-4017-a264-ad563552c169.png');
const rings=await alpha('exec-9e8c7e6c-f984-498b-bac8-6dde277a64e5.png'),parts=[];
for(let i=0;i<4;i++){
 const left=(i%2)*630,top=Math.floor(i/2)*623;
 const ring=await sharp(rings).extract({left,top,width:630,height:623}).resize(362,362,{fit:'fill'}).png().toBuffer();
 parts.push({input:ring,left:i*362,top:0});
}
parts.push({input:await sharp(optics).extract({left:0,top:362,width:1448,height:724}).png().toBuffer(),left:0,top:362});
await sharp({create:{width:1448,height:1086,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('silk-optics'));
