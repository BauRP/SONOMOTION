import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:92,alphaQuality:97}).toFile('web/65-amber-turntable-'+name+'.webp');
await save('bg',source('39ec0009-994d-4057-8984-aaa3012e1e8e'));
await save('record',source('f3afb8e7-3a5c-4d70-9c01-4ff87c9dd856').trim({threshold:15}).resize(1100));
await save('fire',source('23179da7-9f98-4c39-a8ff-37878106b7ae').resize(1500));
