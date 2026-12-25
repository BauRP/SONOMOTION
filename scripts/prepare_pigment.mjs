import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/69-pigment-tide-'+name+'.webp');
await save('brush',source('6158923f-acfe-4f7a-a3d9-72a6c49e116d').resize(1500));
await save('bg',source('daf11e7d-7e85-4c9e-81a5-62a60e13ee79').resize(1460));
await save('torso',source('53f0a152-05cd-4e64-a9c6-7df1a4083924').trim({threshold:10}).resize({height:900}));
