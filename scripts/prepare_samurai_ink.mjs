import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/55-ink-samurai-'+n+'.webp';
await sharp(src('exec-66805a22-a18e-4a6a-93f9-f7877520b7ce.png')).resize(1440,810,{fit:'fill'}).webp({quality:91,effort:5}).toFile(out('bg'));
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<7)r.data[i]=0;return r;}
// The generation contains neutral paper in some nominally transparent cells.
// Convert only the generated dark ink's opacity, excluding paper and gutters.
async function pigment(n){
 const r=await alpha(n);for(let i=0;i<r.data.length;i+=4){
  const l=(r.data[i]*.2126+r.data[i+1]*.7152+r.data[i+2]*.0722),f=Math.max(0,Math.min(1,(205-l)/180));
  r.data[i+3]=Math.round(r.data[i+3]*f);
  r.data[i]=Math.min(28,r.data[i]*.24);r.data[i+1]=Math.min(28,r.data[i+1]*.24);r.data[i+2]=Math.min(28,r.data[i+2]*.24);
 }
 return await sharp(r.data,{raw:r.info}).png().toBuffer();
}
const field=await pigment('exec-ae81858e-f051-472d-a1fe-3910bf10526b.png');
await sharp(field).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('ink-field'));
const clothRaw=await alpha('exec-4bfc3ed6-c31f-4281-a3b2-fae148d6ebf6.png'),cloth=await sharp(clothRaw.data,{raw:clothRaw.info}).png().toBuffer();
for(const [i,name] of ['cloak','scarf','scarf2','cloak2'].entries()){
 const left=i%2*768,top=Math.floor(i/2)*512;
 await sharp(cloth).extract({left,top,width:768,height:512}).resize(720,480,{fit:'fill'}).webp({quality:91,alphaQuality:100,effort:5}).toFile(out(name));
}
const waveform=await pigment('exec-c19ecb3d-4abf-4ec5-b215-7da31d3e8d11.png');
await sharp(waveform).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('ink-wave'));
const samurai=await alpha('exec-ef06a66f-e235-4964-83b8-b61b73bb73da.png');
await sharp(samurai.data,{raw:samurai.info}).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('hero'));
await sharp(src('exec-d6245ae3-3a1b-4215-baf4-3d6dffef2387.png')).resize(960,1200,{fit:'fill'}).webp({quality:90,effort:5}).toFile(out('portrait'));
