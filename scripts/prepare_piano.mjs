import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/72-neon-piano-'+name+'.webp');
await save('bg',source('exec-ac4e5cb0-bfdf-4b98-b08b-0cf01c14bd21.png').resize(1400));
await save('atlas',source('exec-2c9280cb-7819-47b1-91df-709177fbe22f.png').resize(1200,800,{fit:'fill'}));
await save('pipes',source('exec-3eb72560-f763-4a4e-8877-2bc719db1e2a.png').resize(1500,500,{fit:'fill'}));
