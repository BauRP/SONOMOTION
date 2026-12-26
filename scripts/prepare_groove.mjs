import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/81-vinyl-spectrum-'+name+'.webp');
await save('atlas',source('exec-97754037-8747-458c-baf3-3af173a8e764.png').trim({threshold:12}).resize(1600,1600,{fit:'fill'}));
