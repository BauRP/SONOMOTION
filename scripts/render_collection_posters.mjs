// Render offline catalog artwork using the same renderer as preview/export.
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {NEW_SCENES} from '../web/new_scenes.js';
import {render,emptySignal} from '../web/engine.js';
const require=createRequire(import.meta.url),{Canvas,loadImage}=require('skia-canvas'),sharp=require('sharp');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const signal={...emptySignal(),desertRings:[{age:.86,strength:.95},{age:.29,strength:.9}],bass:.75,mid:.60,high:.60,energy:.70,bands:Float32Array.from({length:64},(_,i)=>(.08+.72*Math.sin(i*.24)**2)*Math.exp(-i/170))};
const only=process.argv.find(a=>a.startsWith('--scene='))?.slice(8);
if(only&&!NEW_SCENES.some(e=>e.id===only))throw Error('Unknown collection preset '+only);
for(const e of NEW_SCENES.filter(e=>(!only||e.id===only)&&(!process.argv.includes('--expansion')||Number(e.id.slice(0,2))>=62))){
 const media={};for(const n of e.assets.filter(n=>!n.endsWith('-poster.webp')))media[n]=await loadImage(resolve(root,'web',n));
 const c=new Canvas(480,270),ctx=c.getContext('2d'),m=e.scene==='inkSakura'||e.scene==='filmProjector'?{track:'Song Name',artist:'Artist'}:{};
 render(ctx,{id:e.id,scene:e.scene,texts:[],images:[],bindings:{}},m,signal,2.4,480,270,media);
 await sharp(c.toBufferSync('png')).webp({quality:85,effort:5}).toFile(resolve(root,'web',e.id+'-poster.webp'));
}
