const sheets=['exec-81b2d0e5-d02d-41a8-9bc3-f3b4665f636d.png','exec-0defdae0-e0d5-4423-84db-b4b10f5e69f7.png','exec-47d9d3b9-a58b-45dd-811e-6a95a4639249.png'],halo='exec-163a10d4-6662-4dd7-a924-53519b362353.png',flames='exec-88b01e67-1db8-493b-9874-d1bcf95e7d1c.png';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:89,alphaQuality:95}).toFile('web/70-smoke-circle-'+name+'.webp');
const tiles=await Promise.all(sheets.map(async(id,i)=>({
 input:await source(id).resize(1550,620,{fit:'fill'}).png().toBuffer(),left:0,top:620*i
})));
await save('fx',sharp({create:{width:1550,height:1860,channels:4,background:'#00000000'}}).composite(tiles));
await save('atlas',source(halo).resize(960,960,{fit:'fill'}));
await save('jets',source(flames).resize(1500,500,{fit:'fill'}));
