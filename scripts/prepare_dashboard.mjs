import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/80-dashboard-pulse-'+name+'.webp');
await save('atlas',source('exec-0cb72fe8-2bca-44ae-94c5-1fc944993974.png').trim({threshold:14}).modulate({brightness:0.48,saturation:0.72}).resize(1250,1250,{fit:'fill'}));
await save('bg',source('exec-4a73d35e-8474-4deb-b2a7-069c5d689d2a.png').resize(1500));
