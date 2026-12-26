import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/77-ballet-light-'+name+'.webp');
await save('skirt',source('exec-338738fd-f236-4c7c-9c44-273dd2b7a788.png').trim({threshold:12}).resize(800));
await save('atlas',source('exec-ffe4d041-2e57-4a60-b245-1556643cd9ed.png').resize(1200,600,{fit:'fill'}));
const alpha=await source('exec-2a513c52-f302-4d5b-88d5-e4780b722f6d.png').resize(1000,750,{fit:'fill'}).flatten({background:'#000'}).greyscale().linear(1.6,-146).raw().toBuffer();
await save('fx',sharp({create:{width:1000,height:750,channels:3,background:'#fffaf3'}}).joinChannel(alpha,{raw:{width:1000,height:750,channels:1}}));
