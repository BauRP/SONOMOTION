import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:89,alphaQuality:96}).toFile('web/66-blue-speaker-'+name+'.webp');
await save('rays',source('b1708ce5-e09c-4fc0-a1de-412f161b7dca').resize(1500));
await save('plasma',source('b1f26bda-1782-498b-a219-f56e58ae2f25').resize(960));
await save('vapour',source('39328fbd-5bc5-4dc8-85c1-ba3b249020ee').resize(1152));
await save('shards',source('a6eefe5c-4013-4e56-8c8b-e86d0013c37e').resize(1152,1152,{fit:'fill'}));
