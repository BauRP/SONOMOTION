import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:86,alphaQuality:89}).toFile('web/violet-tree-'+name+'.webp');
await save('core',source('exec-c442aceb-c8f9-4723-980b-b2bd294d7b6b.png').trim({threshold:12}).resize(960));
await save('arms',source('exec-3e848f1d-c8a8-4123-8a03-7877184ee1c1.png').resize(1440,1200,{fit:'fill'}));
