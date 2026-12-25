import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:91,alphaQuality:97}).toFile('web/67-monochrome-rain-'+name+'.webp');
await save('silver',source('ecc7c263-90f4-401e-ad10-a03e161f9e3f').resize(1500));
await save('walker',source('1f361166-095b-450f-af89-35a7dedf659c').trim({threshold:12}).resize({height:880}));
await save('bg',source('6f300a7e-cae1-43f0-80ab-e2a9a6e43167').resize(1500));
