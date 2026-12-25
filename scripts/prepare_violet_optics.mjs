import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/56-violet-headphones-'+n+'.webp';
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<6)r.data[i]=0;return await sharp(r.data,{raw:r.info}).png().toBuffer();}
await sharp(src('exec-ed5a7b61-2de2-455c-a4cf-094a3806e291.png')).resize(1440,810,{fit:'fill'}).webp({quality:91,effort:5}).toFile(out('bg'));
const hero=await alpha('exec-6173bc8d-918b-4566-a4db-61947b73e20a.png');
await sharp(hero).webp({quality:94,alphaQuality:100,effort:5}).toFile(out('hero'));
const hair=await alpha('exec-2bfb36ae-546e-4543-a24b-a40676b2ec71.png');
for(let i=0;i<4;i++){
 const r=await sharp(hair).extract({left:i%2*768,top:Math.floor(i/2)*512,width:768,height:512}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let y=0;y<512;y++)for(let x=0;x<768;x++){const f=Math.min(1,Math.min(x,767-x,y,511-y)/18);r.data[(y*768+x)*4+3]*=f*f*(3-2*f);}
 await sharp(r.data,{raw:r.info}).trim({background:'#00000000',threshold:10}).resize({width:640,withoutEnlargement:true}).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('hair'+(i?i+1:'')));
}
const optics=await alpha('exec-aceb11e5-d524-4d5f-9cf9-bd21670f400d.png');
await sharp(optics).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('violet-optics'));
