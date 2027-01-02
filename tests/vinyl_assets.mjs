import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const expected={
 "sunset-vinyl-cover.webp": [
  1024,
  1024,
  235242,
  "8b9608ba2f6eb3608d450cdd9e0c7dff92acc8dfc62cebc22157cc13bfc75aa5"
 ],
 "sunset-vinyl-sleeve.webp": [
  1024,
  1024,
  113258,
  "083a79a853cb7adf8e69732b3eb96b902ae892c450bb579951e93b40949ace96"
 ],
 "sunset-vinyl-record.webp": [
  1024,
  1024,
  159544,
  "d7aeb0ba9652761751565c7336e9e1035d029394a5d45a6478d4738aea8e2824"
 ],
 "crimson-vinyl-record.webp": [
  1024,
  1024,
  205928,
  "5d10474ea14c1a4582d907d375ce09fed72c2e216303c4c625a4411a97a7d8f3"
 ],
 "crimson-vinyl-label.webp": [
  1024,
  1024,
  122064,
  "213735c2be7e6479270658e65fd56a94cc75c5fe114cdb877d63d0a47528acae"
 ],
 "crimson-vinyl-portrait.webp": [
  1024,
  1536,
  162268,
  "4d5b10161b110d40bda195a0c4e75df60430f2c175edbc0dab8cda0cb9a6c5ab"
 ]
};
export async function loadVinylAssets(base,p){
 const prefix=p.id==='35-sunset-vinyl'?'sunset':p.id==='36-crimson-vinyl'?'crimson':null;
 assert(prefix,'Unexpected vinyl preset '+p.id);
 const names=Object.keys(expected).filter(name=>name.startsWith(prefix+'-vinyl-'));
 assert.deepEqual((p.assets||[]).filter(name=>/^(sunset|crimson)-vinyl-.*\.webp$/.test(name)).sort(),names.slice().sort(),'Three independent stock assets');
 const result={};
 for(const name of names){
  const r=await fetch(base+'/asset/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(name));
  assert(r.ok,'Missing vinyl resource '+name);
  const bytes=Buffer.from(await r.arrayBuffer()),[w,h,size,digest]=expected[name];
  assert.equal(bytes.length,size,'Original asset size '+name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,'Original asset digest '+name);
  const im=await loadImage(bytes);assert.equal(im.width,w,name+' width');assert.equal(im.height,h,name+' height');
  result[name]=im;
 }
 return result;
}
