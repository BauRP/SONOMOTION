import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/71-palm-sunset-'+name+'.webp');
await save('sun',source('exec-b95b3d48-98e9-4e9c-a75f-13a225c88c32.png').trim({threshold:12}).resize(870));
await save('city',source('exec-ff5c481c-1e4e-4837-97a4-c5e515717cd8.png').trim({threshold:14}).resize(1450));
await save('beams',source('exec-91335f21-4f25-42b3-b3ec-46ae79f14cb7.png').resize(1500,500,{fit:'fill'}));
