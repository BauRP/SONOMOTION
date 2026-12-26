import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/74-desert-resonance-'+name+'.webp');
await save('bg',source('exec-87abff07-1a39-4ee4-9e34-247beacacdd4.png').resize(1440));
await save('atlas',source('exec-ff170afa-cc26-410e-9286-cc95527ab00e.png').resize(1500,600,{fit:'fill'}));
await save('stone',source('exec-a65fa01a-da6b-48c3-a383-969ca75ce620.png').trim({threshold:14}).resize({height:870}));
await save('lava',source('exec-10024b8b-9e2a-4427-a18c-8f47957696e7.png').resize(1500,500,{fit:'fill'}));
