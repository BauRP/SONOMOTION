import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/76-mobius-loop-'+name+'.webp');
await save('atlas',source('exec-0f9c8b6c-a1f9-463c-b0d2-606029f8b96d.png').trim({threshold:15}).resize(1300,650,{fit:'fill'}));
await save('fx',source('exec-5ff5c738-eb15-4cf4-b721-545609070385.png').resize(992,744,{fit:'fill'}));
await save('gold',source('exec-d8fc1c0e-bee7-4837-b91f-fc25fec0700d.png').resize(1500,500,{fit:'fill'}));
