import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/73-ink-dragon-'+name+'.webp');
await save('neck',source('exec-39d23e48-3af3-4197-b439-29790850d8b0.png').trim({threshold:12}).resize(900));
await save('tail',source('exec-c9c834a9-8267-4b50-a4df-aba9beaa218c.png').trim({threshold:12}).resize(860));
await save('strokes',source('exec-d0f1e5e1-872f-4521-b701-843023812d68.png').resize(1500,500,{fit:'fill'}));
import {execFileSync} from 'node:child_process';
await save('bg',source('exec-7ce12aa5-36b5-4bde-a445-96c4143f225b.png').resize(1280));
// First run uses the original sky plate from revision 721ac09.
const {data,info}=await sharp(process.argv[3] || execFileSync('git',['show','721ac09d1e646dc9c8745a6a7f6d978193a5b9a6:web/73-ink-dragon-bg.webp'])).extract({left:810,top:27,width:236,height:236}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let i=0;i<data.length;i+=4){
 const red=data[i]-data[i+1];
 data[i+3]=Math.round(255*Math.max(0,Math.min(1,(red-32)/48)));
}
await save('seal',sharp(data,{raw:info}));
