import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images');
const sources={
 hero:'exec-c7c4d83b-3f88-4064-8ee0-4c7129e5513c.png',
 orb:'exec-3f833672-84bd-4776-a02c-92cb64c991b3.png',
 'rose-optics':'exec-5e36d55b-a4be-4567-b746-9ed8e8bb3d93.png',
 stem:'exec-f3257a65-c00f-4c14-9650-2f5aeb3b4bce.png'
};
for(const [name,file] of Object.entries(sources)){
 const {data,info}=await sharp(resolve(root,file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let left=info.width,right=0,top=info.height,bottom=0;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  const i=(y*info.width+x)*4+3;
  if(data[i]<6)data[i]=0;
  if(data[i]>18){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 }
 const img=sharp(data,{raw:info});
 if(name==='stem')img.extract({left,top,width:right-left+1,height:bottom-top+1}).resize({height:1000,withoutEnlargement:true});
 if(name==='hero')img.resize({width:900,withoutEnlargement:true});
 await img.webp({quality:94,alphaQuality:100,effort:5}).toFile('web/61-crimson-rose-'+name+'.webp');
}
