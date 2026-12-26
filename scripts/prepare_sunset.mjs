import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images',id));
const save=(name,input)=>input.webp({quality:91,alphaQuality:96}).toFile('web/79-retro-mountains-'+name+'.webp');
await save('ridge',source('exec-6a7251a2-515c-4910-b6bc-65cf7abe3d4f.png').trim({threshold:15}).resize(1500));
// Widen the gaps progressively towards the horizon.
const rows=[[0,305],[311,365],[374,421],[434,477],[494,533],[556,590],[618,645],[674,695],[729,745],[779,792]];
const sun=`<svg width="900" height="900" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#ffdb97"/><stop offset=".48" stop-color="#ff816a"/><stop offset="1" stop-color="#cc3159"/></linearGradient><clipPath id="b">${rows.map(([a,b])=>'<rect y="'+a+'" width="900" height="'+(b-a)+'"/>').join('')}</clipPath></defs><circle cx="450" cy="450" r="449" fill="url(#a)" clip-path="url(#b)"/></svg>`;
await save('atlas',sharp(Buffer.from(sun)));
