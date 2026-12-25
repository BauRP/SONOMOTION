import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:90,alphaQuality:97}).toFile('web/63-neon-wanderer-'+name+'.webp');
await save('looks',source('27239264-7c82-4c47-94b4-a3e6434c7e4d'));
await save('tubes',source('95c31828-8e7a-4aba-b0bb-65f3e83692d5').extract({left:75,top:0,width:2040,height:724}));
await save('coat',source('bf2d0c1f-3af3-477a-abf8-410cbd6c2760').trim({threshold:14}).resize(800));
await save('gate',source('74aa1747-adca-4fc2-8f25-e62ab2c8278a').resize(1024));
