import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/60-rain-window-'+n+'.webp';
await sharp(src('exec-56e25d19-3f1c-4c2e-bb3a-d2d21fd12c44.png')).resize({width:1600}).webp({quality:94}).toFile(out('bg'));
for(const [name,file] of [['rain-optics','exec-2179469b-bcb2-4e1e-aca9-e91724dda3c4.png'],['beads','exec-845f1f48-e068-4b56-b995-4d1a0963c2fe.png']]){
 const {data,info}=await sharp(src(file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let i=3;i<data.length;i+=4)if(data[i]<6)data[i]=0;
 await sharp(data,{raw:info}).webp({quality:94,alphaQuality:100,effort:5}).toFile(out(name));
}
// Blur each lamp separately, without picking up the neighbouring cell.
const original=process.argv[3]||execFileSync('git',['show','688885f20cf3fc7e4e84c858c5682af5f7f34686:'+out('lights')]),layers=[];
for(let i=0;i<8;i++){
 const left=i%4*160,top=Math.floor(i/4)*160;
 const input=await sharp(original).extract({left,top,width:160,height:160}).resize(100,100).extend({top:30,left:30,bottom:30,right:30,background:'#00000000'}).png().toBuffer();
 layers.push({left,top,input:await sharp(input).blur(14).modulate({brightness:1.55}).png().toBuffer()});
}
await sharp({create:{width:640,height:320,channels:4,background:'#00000000'}}).composite(layers).webp({quality:95,alphaQuality:100}).toFile(out('lights'));
