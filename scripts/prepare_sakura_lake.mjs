import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:91,alphaQuality:97}).toFile('web/64-sakura-night-'+name+'.webp');
await save('bg',source('4e3e67f6-387c-4e08-9141-cb0e52497e49').resize(1500));
await save('trunk',source('00e83b3a-5526-426b-a647-dd7bfbce5994').resize(1350));
await save('moon-rays',source('f4cf2602-65f7-4aa3-a503-2c4f7a6c7025').resize(1629));
