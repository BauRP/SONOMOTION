import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadVinylAssets(base,p){
 const result={};for(const name of p.assets||[]){if(!/^(sunset|crimson)-vinyl-.*\.webp$/.test(name))continue;const r=await fetch(base+'/asset/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(name));if(!r.ok)throw Error('Missing vinyl resource '+name);result[name]=await loadImage(Buffer.from(await r.arrayBuffer()));}
 if(Object.keys(result).length!==3)throw Error('Expected three vinyl assets for '+p.id);return result;
}
