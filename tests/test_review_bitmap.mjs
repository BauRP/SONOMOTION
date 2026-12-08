import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {installBitmapCanvasSources,loadMissingReviewImages} from './review_bitmap.mjs';
const {Canvas,Image,loadImage}=createRequire(import.meta.url)('skia-canvas'),raw=c=>c.toBufferSync('raw',{colorType:'rgba'});
const source=new Canvas(240,100),g=source.getContext('2d');g.fillStyle='#080a10';g.fillRect(0,0,240,100);
for(let j=0;j<48;j++){g.beginPath();g.strokeStyle='hsla('+j*7+',100%,60%,.6)';g.shadowColor='#ff99aa';g.shadowBlur=3;g.roundRect(j*5,12,3,80,1);g.stroke();}
function tiles(){const c=new Canvas(240,60),d=c.getContext('2d');for(let row=0;row<20;row++)for(let col=0;col<6;col++)d.drawImage(source,col*40,row*5,40,4,col*40,row*3,40,3);return raw(c);}
const expected=tiles(),patch=installBitmapCanvasSources(Canvas,Image);
try{
 assert(expected.equals(tiles()),'All actual raster pixels must be equal');assert.deepEqual(patch.stats(),{snapshots:1,hits:119});
 const src=new Canvas(8,8),a=src.getContext('2d'),dst=new Canvas(8,8),b=dst.getContext('2d'),capture=()=>{b.reset();b.drawImage(src,0,0);return [...raw(dst).subarray(0,4)];};
 a.fillStyle='#ff0000';a.fillRect(0,0,8,8);assert.deepEqual(capture(),[255,0,0,255]);
 a.fillStyle='#0000ff';a.fillRect(0,0,8,8);assert.deepEqual(capture(),[0,0,255,255]);
 a.clearRect(0,0,8,8);assert.deepEqual(capture(),[0,0,0,0]);
 a.fillStyle='#00ff00';a.fillRect(0,0,8,8);assert.deepEqual(capture(),[0,255,0,255]);
 src.width=src.width;assert.deepEqual(capture(),[0,0,0,0]);
 a.fillStyle='#ffaa33';a.fillRect(0,0,8,8);assert.deepEqual(capture(),[255,170,51,255]);a.reset();assert.deepEqual(capture(),[0,0,0,0]);
}finally{patch.restore();}
const transparent=new Canvas(60,40),tg=transparent.getContext('2d'),gradient=tg.createLinearGradient(0,0,60,40);gradient.addColorStop(0,'rgba(252,25,80,0)');gradient.addColorStop(1,'rgba(30,210,220,.8)');tg.fillStyle=gradient;tg.fillRect(0,0,60,40);
function blend(){const c=new Canvas(140,100),d=c.getContext('2d');d.fillStyle='#182532';d.fillRect(0,0,140,100);d.globalCompositeOperation='screen';d.globalAlpha=.7;d.drawImage(transparent,2,3,54,31,4,5,132,90);return raw(c);}
const normal=blend(),again=installBitmapCanvasSources(Canvas,Image);try{assert(normal.equals(blend()),'Transparent scaled optical layer must retain every pixel');}finally{again.restore();}
const fetchOriginal=globalThis.fetch,media=new Map(),preset={id:'46-violet-tree',_revision:'revision-a',assets:['a.png','b.webp','font.ttf']},calls=[];
try{
 globalThis.fetch=async url=>{calls.push(url);return new Response(source.toBufferSync('png'),{status:200});};
 const first=await loadMissingReviewImages('http://127.0.0.1:1',preset,{},loadImage,media);assert.deepEqual(Object.keys(first),['a.png','b.webp']);assert.equal(calls.length,2);
 const second=await loadMissingReviewImages('http://127.0.0.1:1',preset,{},loadImage,media);assert.equal(second['a.png'],first['a.png']);assert.equal(calls.length,2);
 await loadMissingReviewImages('http://127.0.0.1:1',{...preset,_revision:'revision-b'}, {},loadImage,media);assert.equal(calls.length,4);assert(calls[2].endsWith('rev=revision-b'));
 globalThis.fetch=async()=>new Response('',{status:404});await assert.rejects(loadMissingReviewImages('http://127.0.0.1:1',{...preset,_revision:'revision-c'},{},loadImage,media),/missing packaged review image/);
}finally{globalThis.fetch=fetchOriginal;}
console.log('Native review bitmap: exact opaque/translucent raster, invalidation and packaged media revision PASS');
