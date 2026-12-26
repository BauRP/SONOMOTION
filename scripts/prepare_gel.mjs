import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/75-cellular-wave-'+name+'.webp');
await save('bg',source('exec-a0224d5b-9325-4cc6-885a-7e4eae7eb8b2.png').resize(1350));
await save('orb',source('exec-a5caa3b0-e12e-4673-a9a3-c057a8e6af0e.png').trim({threshold:18}).resize(850));
await save('prism',source('exec-fd87d46d-f344-4fc3-b816-837027d7bb86.png').resize(1500,500,{fit:'fill'}));
