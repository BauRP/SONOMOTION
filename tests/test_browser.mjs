import {NEW_SCENES} from '../web/new_scenes.js';
import {WALK_RIG_ASSETS} from '../web/walk_rig.js';
import {startTestServer} from './test_server_process.mjs';
import assert from 'node:assert/strict';
import {runMedia} from './test_media_process.mjs';
import {once} from 'node:events';
import {mkdtempSync,rmSync,readdirSync,readFileSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {exportDeadlineError,HARD_LIMIT_MS} from './export_test_deadline.mjs';
const home=mkdtempSync(join(tmpdir(),'sono-browser-'));
const child=startTestServer(home);
let browser;
// A missing expected route must fail with its own diagnostic, not hang the Windows job.
async function waitForGate(promise,label,timeout=60000){
 let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out waiting for '+label)),timeout);})]);}finally{clearTimeout(timer);}
}
async function openCategory(page,id){const categories=page.locator('#catalogCategories');if(await categories.getAttribute('aria-pressed')!=='true')await categories.click();const preset=page.locator('#catalog button[data-id="'+id+'"]');await preset.waitFor({state:'attached'});const section=preset.locator('xpath=ancestor::section[contains(@class,"catalog-category")]');const toggle=section.locator('.category-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();}
try{
 const base=await child.ready;
 const info=await (await fetch(base+'/api/info')).json();assert(info.ffmpeg);assert.equal(info.previewVolume,50);
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const stockCatalog=(await (await fetch(base+'/api/presets')).json()).presets;
 const order=stockCatalog.map(p=>p.id);
 assert(order.includes('99-snow-globe')&&order.indexOf('100-frost-pines')>order.indexOf('99-snow-globe'));
 const stockMedia=stockCatalog.flatMap(p=>(p.assets||[]).filter(name=>/\.(png|jpe?g|webp)$/i.test(name)).map(name=>[p.id,name,p._revision]));
 const walkStock=stockMedia.filter(([id])=>id==='03-walk').map(([,name])=>name).sort();
 assert.deepEqual(walkStock,['walk-bag-girl.webp','walk-bob-girl.webp','walk-collared-male.webp','walk-hero.webp','walk-male-1.webp','walk-male-2.webp','walk-ponytail-girl.webp','walk-sixth-0.png','walk-sixth-1.png','walk-sixth-2.png','walk-sixth-3.png','walk-sixth-expression.png','walk-sweater-male.webp',...WALK_RIG_ASSETS,'walk-motion-poster.webp'].sort(),'Expected original assets plus complete fast motion bundle');
 const otherStock=stockMedia.filter(([id])=>id!=='03-walk'&&!NEW_SCENES.some(e=>e.id===id));
 assert.deepEqual(otherStock.filter(([id])=>id==='82-storm-wave').map(([,name])=>name).sort(),['squall.webp','thunder-cloud.webp']);
 assert(!order.includes('23-chrome-dj'));
 assert.deepEqual(stockCatalog.find(p=>p.id==='37-cyan-crowd').assets,['cyan-crowd-art.webp']);
 assert.deepEqual(stockCatalog.flatMap(p=>(p.assets||[]).filter(n=>n.endsWith('.glb')).map(n=>[p.id,n])).sort(),
  [['15-christmas','winter.glb'],['63-neon-wanderer','wanderer.glb']]);
 assert.equal(otherStock.length,97,'Expected non-Walk stock image inventory');
 assert.equal(stockMedia.length,walkStock.length+otherStock.length+NEW_SCENES.reduce((sum,e)=>sum+e.assets.length,0),'Expected stock image inventory');
 for(const e of NEW_SCENES)assert.deepEqual(stockCatalog.find(p=>p.id===e.id).assets,e.scene==='neonWanderer'?[...e.assets,'wanderer.glb']:e.assets);
 for(const name of ['violet-tree-core.webp','violet-tree-arms.webp'])assert(stockMedia.some(([id,n])=>id==='46-violet-tree'&&n===name),name);
 const walkRequests=[];page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/asset/03-walk/'))walkRequests.push(u.pathname.split('/').pop());});
 const pendingStock=stockMedia.filter(([id,name])=>NEW_SCENES.some(e=>e.id===id)?name===id+'-poster.webp':id!=='03-walk'||name==='walk-motion-poster.webp'||WALK_RIG_ASSETS.includes(name)).map(([id,name,revision])=>page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/asset/'+encodeURIComponent(id)+'/'+encodeURIComponent(name)&&u.searchParams.get('rev')===String(revision)&&r.ok();},{timeout:60000}));
 await Promise.all([page.goto(base),...pendingStock]);
 console.log('Browser: exact revision catalog images and compact Walk rig preloaded PASS');
 assert.equal(await page.locator('#count').textContent(),'115');
 for(const e of NEW_SCENES)assert.equal(await page.locator('#catalog button[data-id="'+e.id+'"]').count(),1);
 await page.locator('#catalogCategories').click();
 assert.equal(await page.locator('#catalog button[data-id="83-echo-woods"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="84-misty-valley"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="85-lava-sound"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="118-storm-beacon"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="117-poly-peak"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="116-terra-sound"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'abstract');
 assert.equal(await page.locator('#catalog button[data-id="115-paper-autumn"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="114-neon-oasis"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="113-firefly-grove"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="112-vector-canyon"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="111-rainbow-pasture"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="110-paper-winter"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="109-starlit-fir"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="108-midnight-castle"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="107-ice-fireworks"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="106-luminous-stag"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="105-snow-hamlet"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="104-prism-bauble"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="103-spectrum-fir"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="102-ginger-cottage"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="101-winter-woofer"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="100-frost-pines"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="99-snow-globe"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="98-neon-noel"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="97-neon-summit"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'abstract');
 assert.equal(await page.locator('#catalog button[data-id="96-hot-spring"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="95-glow-meadow"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="94-sakura-lake"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="93-bamboo-zen"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="92-neon-cove"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="91-jungle-glow"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="90-aurora-beats"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="89-neon-canyon"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="88-neon-woods"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="87-terra-gold"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'abstract');
 assert.equal(await page.locator('#catalog button[data-id="86-flora-beat"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 assert.equal(await page.locator('#catalog button[data-id="82-storm-wave"]').locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),'nature');
 for(const e of NEW_SCENES){const b=page.locator('#catalog button[data-id="'+e.id+'"]');assert.equal(await b.locator('xpath=ancestor::section[contains(@class,"catalog-category")]').getAttribute('data-category'),e.category);}
 await page.locator('#catalogAll').click();
 for(const e of NEW_SCENES)assert.equal(await page.locator('#catalog button[data-id="'+e.id+'"]').count(),1);
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled);
 await openCategory(page,'03-walk');
 await page.locator('#catalog button[data-id="03-walk"]').click();
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled&&document.querySelector('#catalog button[data-id="03-walk"]').getAttribute('aria-pressed')==='true',null,{timeout:60000});
 assert.equal(errors.length,0);
 assert.deepEqual([...new Set(walkRequests)].sort(),[...WALK_RIG_ASSETS,'walk-motion-poster.webp'].sort(),'Cold selection must not request legacy sheets or hundreds of frames');
 console.log('Browser: lightweight initial Walk selection uses already decoded rig assets PASS');
 await openCategory(page,stockCatalog[0].id);
 await page.locator('#catalog button[data-id="'+stockCatalog[0].id+'"]').click();
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled);
 await page.waitForFunction(()=>{const img=document.querySelector('.brand img.mark');return img?.complete && img.naturalWidth===1024 && img.naturalHeight===1024;});
 assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'sonomotion.png');
 const brandResponse=await fetch(base+'/sonomotion.png');assert(brandResponse.ok);assert(['image/png','image/webp'].includes(brandResponse.headers.get('content-type')));
 const brandBounds=await page.locator('.brand img.mark').boundingBox();assert(brandBounds.width===40&&brandBounds.height===40);
 await page.locator('#catalog button[data-id="05-halo"]').waitFor({state:'attached'});
 // Project opening must unlock the UI and revoke an unadopted photo URL
 // when image decoding never settles. Shorten only this injected test deadline.
 const projectPreset=stockCatalog.find(p=>p.images?.length);
 assert(projectPreset);
 const projectPng=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=8;return c.toDataURL('image/png').split(',')[1];});
 const projectPhoto=Buffer.from(projectPng,'base64');
 const projectHeader=Buffer.from(JSON.stringify({version:1,preset:projectPreset.id,revision:projectPreset._revision,options:{aspect:'landscape',resolution:'1080',fps:'60',quality:'high'},texts:[],media:[{kind:'photo',id:projectPreset.id,revision:projectPreset._revision,field:projectPreset.images[0].id,type:'image/png',size:projectPhoto.length}],appearance:[]}));
 const projectLength=Buffer.alloc(4);projectLength.writeUInt32BE(projectHeader.length);
 const projectFile=Buffer.concat([Buffer.from('SONOPROJECT1\n'),projectLength,projectHeader,projectPhoto]);
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled);
 const beforeProjectScene=await page.locator('#sceneName').textContent();
 await page.evaluate(()=>{
  const decode=HTMLImageElement.prototype.decode, timer=window.setTimeout, revoke=URL.revokeObjectURL;
  window.__projectPhotoProbe={decode,timer,revoke,url:null,revoked:false};
  HTMLImageElement.prototype.decode=function(){if(!this.src.startsWith('blob:'))return decode.call(this);window.__projectPhotoProbe.url=this.src;return new Promise(()=>{});};
  window.setTimeout=function(fn,ms,...args){return timer.call(window,fn,ms===60000&&String(fn).includes('Ресурс не отвечает')?50:ms,...args);};
  URL.revokeObjectURL=function(url){if(url===window.__projectPhotoProbe.url)window.__projectPhotoProbe.revoked=true;return revoke.call(URL,url);};
 });
 try{
  await page.locator('#projectFile').setInputFiles({name:'stalled.sonoproject',mimeType:'application/octet-stream',buffer:projectFile});
  await page.waitForFunction(()=>window.__projectPhotoProbe.revoked&&!document.getElementById('projectFile').disabled,{},{timeout:5000});
  assert.match(await page.locator('#status').textContent(),/Не удалось открыть проект: Ресурс не отвечает/);
  assert.equal(await page.locator('#sceneName').textContent(),beforeProjectScene);
  assert(!await page.locator('#refresh').isDisabled());
 }finally{await page.evaluate(()=>{const p=window.__projectPhotoProbe;HTMLImageElement.prototype.decode=p.decode;window.setTimeout=p.timer;URL.revokeObjectURL=p.revoke;delete window.__projectPhotoProbe;});}
 console.log('Project photo decode deadline: original scene retained, URL revoked, UI unlocked PASS');
 // A stalled project header read must also release the UI without adopting data.
 for(const mode of ['magic','length','manifest']){
  await page.evaluate(mode=>{
   const readText=Blob.prototype.text,readBuffer=Blob.prototype.arrayBuffer,timer=window.setTimeout;
   window.__projectReadProbe={readText,readBuffer,timer,hit:false};
   Blob.prototype.text=function(){if((mode==='magic'&&this.size===13)||(mode==='manifest'&&this.size>13)){window.__projectReadProbe.hit=true;return new Promise(()=>{});}return readText.call(this);};
   Blob.prototype.arrayBuffer=function(){if(mode==='length'&&this.size===4){window.__projectReadProbe.hit=true;return new Promise(()=>{});}return readBuffer.call(this);};
   window.setTimeout=function(fn,ms,...args){return timer.call(window,fn,ms===60000&&String(fn).includes('Ресурс не отвечает')?50:ms,...args);};
  },mode);
  try{
   await page.locator('#projectFile').setInputFiles({name:'stalled-header.sonoproject',mimeType:'application/octet-stream',buffer:projectFile});
   await page.waitForFunction(()=>window.__projectReadProbe.hit&&!document.getElementById('projectFile').disabled,{},{timeout:5000});
   assert.match(await page.locator('#status').textContent(),/Не удалось открыть проект: Ресурс не отвечает/);
   assert.equal(await page.locator('#sceneName').textContent(),beforeProjectScene);
  }finally{await page.evaluate(()=>{const p=window.__projectReadProbe;Blob.prototype.text=p.readText;Blob.prototype.arrayBuffer=p.readBuffer;window.setTimeout=p.timer;delete window.__projectReadProbe;});}
 }
 console.log('Project magic, length and manifest read deadlines: prior scene retained PASS');
 // A lost PNG callback must not issue a second request or keep capture locked.
 const existingSnapshots=new Set(readdirSync(info.output).filter(name=>name.endsWith('.png')));
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled);
 const captureProbe=await page.evaluate(async()=>{
  const canvas=document.getElementById('preview'),button=document.getElementById('snapshot');
  const original=canvas.toBlob,timer=window.setTimeout;let calls=0,late;
  canvas.toBlob=callback=>{calls++;late=callback;};
  window.setTimeout=function(fn,ms,...args){return timer.call(window,fn,ms===15000&&String(fn).includes('Ресурс не отвечает')?50:ms,...args);};
  try{
   const first=button.onclick(),locked=button.disabled;await button.onclick();await first;
   const unlocked=!button.disabled,failed=document.getElementById('status').textContent;
   late(new Blob(['late callback']));await Promise.resolve();
   return {calls,locked,unlocked,failed};
  }finally{canvas.toBlob=original;window.setTimeout=timer;}
 });
 assert.equal(captureProbe.calls,1);assert(captureProbe.locked&&captureProbe.unlocked);
 assert.match(captureProbe.failed,/Ресурс не отвечает/);
 assert.deepEqual(readdirSync(info.output).filter(name=>name.endsWith('.png')).sort(),[...existingSnapshots].sort());
 await page.locator('#snapshot').click();
 await page.waitForFunction(()=>!document.getElementById('snapshot').disabled&&document.getElementById('status').textContent.startsWith('Снимок сохранён:'),{},{timeout:35000});
 const newSnapshots=readdirSync(info.output).filter(name=>name.endsWith('.png')&&!existingSnapshots.has(name));
 assert.equal(newSnapshots.length,1);const snapshotPath=join(info.output,newSnapshots[0]);
 assert.equal(readFileSync(snapshotPath).subarray(0,8).toString('hex'),'89504e470d0a1a0a');rmSync(snapshotPath);
 console.log('Snapshot: stalled callback, duplicate click, late callback and successful actual PNG retry PASS');
 // Compact header, no duplicate music or import controls. Keep the only
 // music chooser and existing catalog refresh semantics.
 assert.equal(await page.locator('#chooseMusicTop,#choosePreset,#presetFile,.catalog-import').count(),0);
 assert.equal(await page.locator('#chooseMusic').count(),1);
 assert.equal(await page.locator('.side-title #count + #refresh').count(),1);
 assert.equal((await page.locator('#refresh').textContent()).trim(),'');
 assert.equal(await page.locator('#refresh svg').count(),1);
 assert.equal(await page.locator('#refresh').getAttribute('aria-label'),'Обновить список визуализаций');
 const refreshBounds=await page.locator('#refresh').boundingBox();assert.equal(refreshBounds.width,refreshBounds.height);assert(refreshBounds.width<=32);
 assert.equal(await page.locator('#catalog .preset[data-access="premium"]').count(),0);
 assert.equal(await page.locator('#catalog .preset-crown:not([hidden])').count(),0);
 assert.equal(await page.locator('#catalog .preset[data-access="free"]').count(),await page.locator('#catalog .preset').count());
 // Exercise the dormant classification in an isolated test page; no real
 // stock ID is designated paid in production and no purchase occurs.
 const premiumPage=await browser.newPage();
 try{
  await premiumPage.route('**/app.js',async route=>{
   const response=await route.fetch(),src=await response.text(),marker='const premiumPresetIds=new Set();';
   assert(src.includes(marker));const assetMarker='function loadAssets(p){';assert(src.includes(assetMarker));await route.fulfill({response,body:src.replace(marker,"const premiumPresetIds=new Set(['05-halo']);").replace(assetMarker,assetMarker+"if(window.__failProjectAssets)return Promise.reject(Error('injected project asset failure'));")});
  });
  await premiumPage.goto(base);
  await premiumPage.locator('#catalog button[data-id="05-halo"]').waitFor({state:'attached'});
  await premiumPage.locator('#catalogAll').click();
  const marked=premiumPage.locator('#catalog button[data-id="05-halo"]');
  assert.equal(await marked.getAttribute('data-access'),'premium');
  assert(await marked.locator('.preset-crown').isVisible());
  assert.equal(await premiumPage.locator('.preset-crown:visible').count(),1);
  await premiumPage.evaluate(()=>document.addEventListener('sonomotion:premium-request',e=>{window.__requestedPremium=e.detail.presetId;}));
  const before=await premiumPage.locator('#sceneName').textContent();
  await marked.click();
  assert.equal(await premiumPage.evaluate(()=>window.__requestedPremium),'05-halo');
  assert.equal(await premiumPage.locator('#sceneName').textContent(),before);
  assert.match(await premiumPage.locator('#status').textContent(),/Покупка пока недоступна/);
  await premiumPage.locator('#catalogCategories').click();await openCategory(premiumPage,'05-halo');
  assert(await marked.locator('.preset-crown').isVisible());
  // Failed scene preparation must never be overwritten by a project success message.
  await premiumPage.waitForFunction(()=>!document.getElementById('snapshot').disabled);
  await premiumPage.evaluate(()=>{window.__failProjectAssets=true;});
  await premiumPage.locator('#projectFile').setInputFiles({name:'asset-failure.sonoproject',mimeType:'application/octet-stream',buffer:projectFile});
  await premiumPage.waitForFunction(()=>!document.getElementById('projectFile').disabled&&document.getElementById('status').textContent.includes('injected project asset failure'),{},{timeout:30000});
  assert(await premiumPage.locator('#snapshot').isDisabled());
  await premiumPage.evaluate(()=>{window.__failProjectAssets=false;});
  await premiumPage.locator('#refresh').click();
  await premiumPage.waitForFunction(()=>!document.getElementById('snapshot').disabled,{},{timeout:30000});
  await premiumPage.waitForFunction(()=>!document.getElementById('status').textContent.includes('injected project asset failure'));
  await premiumPage.evaluate(()=>{window.__failProjectAssets=true;});
  await premiumPage.locator('#newProject').click();
  await premiumPage.locator('#confirmAccept').click();
  await premiumPage.waitForFunction(()=>!document.getElementById('newProject').disabled&&document.getElementById('status').textContent.includes('injected project asset failure'),{},{timeout:30000});
  assert(await premiumPage.locator('#snapshot').isDisabled());
  await premiumPage.evaluate(()=>{window.__failProjectAssets=false;});
  await premiumPage.locator('#refresh').click();
  await premiumPage.waitForFunction(()=>!document.getElementById('snapshot').disabled,{},{timeout:30000});
  console.log('Project scene failures remain visible; refresh recovers after open and reset PASS');
 }finally{await premiumPage.close();}
 console.log('Browser: compact header, removed import/music duplicate, all-free catalog and isolated future premium marker PASS');

 // The real embedded font must load without relying on host fonts or network.
 const multilingual='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘҒҚҢӨҰҮҺІәғқңөұүһі0123456789';
 const fontLoaded=await page.evaluate(async sample=>{
  const faces=await document.fonts.load('400 32px "Bad Script"',sample);
  return faces.some(f=>f.family.replace(/['"]/g,'')==='Bad Script'&&f.status==='loaded');
 },multilingual);
 assert(fontLoaded,'Embedded multilingual Bad Script must load in browser');
 const css=await (await fetch(base+'/style.css')).text();
 assert(css.includes('SIL OPEN FONT LICENSE'));
 const font=Buffer.from(css.match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/)[1],'base64');
 const u16=p=>font.readUInt16BE(p),u32=p=>font.readUInt32BE(p);
 let cmap=0;
 for(let i=0;i<u16(4);i++){const p=12+16*i;if(font.toString('ascii',p,p+4)==='cmap')cmap=u32(p+8);}
 assert(cmap>0);
 const tables=Array.from({length:u16(cmap+2)},(_,i)=>cmap+u32(cmap+4+8*i+4)).filter(p=>u16(p)===4);
 assert(tables.length>0);
 function hasGlyph(cp){
  return tables.some(p=>{
   const n=u16(p+6)/2,e=p+14,st=e+2*n+2,delta=st+2*n,range=delta+2*n;
   for(let j=0;j<n;j++){const first=u16(st+2*j),last=u16(e+2*j);if(cp<first||cp>last)continue;
    const r=u16(range+2*j),g=r?u16(range+2*j+r+2*(cp-first)):cp;
    return g!==0&&((g+u16(delta+2*j))&65535)!==0;
   }
   return false;
  });
 }
 for(const ch of multilingual)assert(hasGlyph(ch.codePointAt(0)),'Missing real glyph '+ch);
 console.log('Browser: offline neon font loaded, 146 English/Russian/Kazakh letters and digits verified in cmap PASS');

 // A failed library refresh must retain the previous catalog and allow
 // another refresh. Do not replace the displayed library with an empty one.
 const catalogBefore=await page.locator('#catalog button[data-id]').count();
 await page.route('**/api/presets',route=>route.abort('failed'));
 try{
  await page.locator('#refresh').click();
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Ошибка библиотеки'));
  assert.equal(await page.locator('#catalog button[data-id]').count(),catalogBefore);
 }finally{await page.unroute('**/api/presets');}
 const refreshed=page.waitForResponse(r=>r.url().endsWith('/api/presets')&&r.ok());
 await page.locator('#refresh').click();await refreshed;
 assert.equal(await page.locator('#catalog button[data-id]').count(),catalogBefore);
 console.log('Browser: failed library refresh retains catalog and permits retry PASS');
 // Save both output choices, restore on a fresh page and reject unauthorized
 // or unsupported settings without changing the saved file.
 assert.equal(await page.locator('#aspect').inputValue(),'landscape');
 assert.equal(await page.locator('#res').inputValue(),'1080');
 await page.locator('#aspect').selectOption('portrait');
 await page.locator('#res').selectOption('720');
 await page.waitForFunction(async()=>{const x=(await (await fetch('/api/info')).json()).outputSettings;return x.aspect==='portrait'&&x.resolution==='720';});
 for(const [token,query,status] of [['wrong','aspect=landscape&resolution=1080',403],[info.token,'aspect=invalid&resolution=720',400],[info.token,'aspect=portrait&resolution=2160',400],[info.token,'aspect=portrait&aspect=landscape&resolution=720',400]]){
  const r=await fetch(base+'/api/output-settings?'+query,{method:'POST',headers:{'X-MVS-Token':token},body:''});
  assert.equal(r.status,status);
 }
 await page.reload();
 await page.locator('#catalog button[data-id="05-halo"]').waitFor({state:'attached'});
 assert.equal(await page.locator('#aspect').inputValue(),'portrait');
 assert.equal(await page.locator('#res').inputValue(),'720');
 assert(await page.locator('#preview').evaluate(c=>c.width<c.height));
 await page.locator('#aspect').selectOption('landscape');
 await page.locator('#res').selectOption('1080');
 await page.waitForFunction(async()=>{const x=(await (await fetch('/api/info')).json()).outputSettings;return x.aspect==='landscape'&&x.resolution==='1080';});
 await page.locator('#aspect').selectOption('square');
 await page.locator('body').click({position:{x:4,y:4}});
 await page.keyboard.press('Control+z');await page.waitForFunction(()=>document.getElementById('aspect').value==='landscape');
 await page.keyboard.press('Control+Shift+z');await page.waitForFunction(()=>document.getElementById('aspect').value==='square');
 await page.keyboard.press('Control+z');await page.waitForFunction(()=>document.getElementById('aspect').value==='landscape');
 console.log('Browser: output settings restore and invalid/unauthorized updates rejected PASS');
 // Preferences are independent of the renderer and output settings.
 assert.deepEqual(info.uiPreferences,{language:'ru',theme:'dark'});
 assert.equal(await page.locator('.topright .tag').count(),0);
 assert.equal(await page.locator('.category-toggle[aria-expanded="true"]').count(),0);
 assert(await page.evaluate(()=>[...document.querySelectorAll('.catalog-category')].every(section=>{
  const toggle=section.querySelector('.category-toggle'),label=toggle.querySelector('.category-heading'),arrow=toggle.querySelector('.category-arrow'),body=section.querySelector('.category-grid');
  const a=arrow.getBoundingClientRect(),l=label.getBoundingClientRect(),b=toggle.getBoundingClientRect();
  return section.firstElementChild===toggle&&toggle.nextElementSibling===body&&body.hidden&&getComputedStyle(body).display==='none'&&a.left>=l.right&&Math.abs((a.top+a.bottom)-(l.top+l.bottom))<4&&b.height<=36&&section.getBoundingClientRect().height<=44;
 })), 'Compact closed categories must have the arrow in their header on the right');
 // Mode switch reuses every card and preserves selection and category state.
 const catalogIds=await page.locator('#catalog .preset').evaluateAll(nodes=>nodes.map(n=>n.dataset.id).sort());
 await page.evaluate(()=>{window.__catalogCards=new Map([...document.querySelectorAll('#catalog .preset')].map(n=>[n.dataset.id,n]));});
 const selectedBefore=await page.locator('#sceneName').textContent();
 await page.locator('#catalogAll').click();
 assert.equal(await page.locator('#catalogAll').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#catalogCategories').getAttribute('aria-pressed'),'false');
 assert.deepEqual(await page.locator('#catalogFlat .preset').evaluateAll(nodes=>nodes.map(n=>n.dataset.id).sort()),catalogIds);
 assert.equal(await page.locator('.catalog-category:visible').count(),0);
 assert(await page.locator('#catalogFlat').isVisible());
 await page.locator('#catalogCategories').click();
 assert.equal(await page.locator('#catalogCategories').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#catalogFlat').isVisible(),false);
 assert(await page.evaluate(()=>[...document.querySelectorAll('#catalog .preset')].every(n=>window.__catalogCards.get(n.dataset.id)===n)));
 assert.equal(await page.locator('#sceneName').textContent(),selectedBefore);
 // Measure SVG centre relative to its own header before/after repeated opening.
 for(const id of ['neon','retro','characters','tech']){
  const toggle=page.locator('[data-category="'+id+'"] .category-toggle');
  const metrics=()=>toggle.evaluate(el=>{const a=el.querySelector('.category-arrow'),r=a.getBoundingClientRect(),b=el.getBoundingClientRect();return {x:r.x-b.x,y:r.y-b.y,w:r.width,h:r.height,header:b.height,rotation:getComputedStyle(a).transform};});
  const before=await metrics();await toggle.click();const after=await metrics();
  for(const k of ['x','y','w','h','header'])assert(Math.abs(before[k]-after[k])<.1,k+' '+id);
  assert.notEqual(before.rotation,after.rotation);
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  await toggle.click();const closed=await metrics();assert.deepEqual(closed,before);
 }
 // Opening another category must not unexpectedly close an earlier one.
 for(const id of ['neon','retro','characters'])await page.locator('[data-category="'+id+'"] .category-toggle').click();
 assert.equal(await page.locator('.category-toggle[aria-expanded="true"]').count(),3);
 await page.locator('#catalogAll').click();await page.locator('#catalogCategories').click();
 assert.equal(await page.locator('.category-toggle[aria-expanded="true"]').count(),3);
 for(const id of ['neon','retro','characters'])await page.locator('[data-category="'+id+'"] .category-toggle').click();
 console.log('Browser: all/category modes, stable arrow geometry, independent category state and card identity PASS');
 // All settings pages share a single native modal and scroll viewport.
 const checkSettingsLayout=async(view,scrollRequired=true)=>{
  const result=await page.evaluate(({view,scrollRequired})=>{
   const d=document.getElementById('preferences'),s=document.getElementById('preferencesScroll'),head=d.querySelector('.preferences-head'),r=d.getBoundingClientRect(),sr=s.getBoundingClientRect(),hr=head.getBoundingClientRect();
   const owners=[d,...d.querySelectorAll('*')].filter(el=>el.getClientRects().length&&['auto','scroll'].includes(getComputedStyle(el).overflowY));
   return {valid:d.open&&document.querySelectorAll('dialog[open]').length===1&&owners.length===1&&owners[0]===s&&getComputedStyle(d).overflowY==='hidden'&&Math.abs(r.width-innerWidth*.8)<2&&Math.abs(r.height-innerHeight*.8)<2&&Math.abs(r.left-(innerWidth-r.width)/2)<2&&Math.abs(r.top-(innerHeight-r.height)/2)<2&&sr.top>=hr.bottom-1&&sr.bottom<=r.bottom+1&&(!scrollRequired||s.scrollHeight>s.clientHeight)&&!document.getElementById(view).hidden,owners:owners.map(e=>e.id)};
  },{view,scrollRequired});assert(result.valid,JSON.stringify(result));
 };
 for(const [width,height] of [[1168,734],[800,550],[640,450]]){
  await page.setViewportSize({width,height});await page.locator('#openSettings').click();await checkSettingsLayout('preferencesMain');
  await page.locator('#openShortcuts').click();await checkSettingsLayout('shortcutDialog');
  assert.equal(await page.locator('#shortcutList button').count(),15);
  await page.locator('#resetShortcuts').scrollIntoViewIfNeeded();
  const bottom=await page.evaluate(()=>{
   const s=document.getElementById('preferencesScroll'),d=document.getElementById('preferences'),b=document.getElementById('resetShortcuts').getBoundingClientRect(),r=s.getBoundingClientRect(),h=d.querySelector('.preferences-head').getBoundingClientRect();
   return s.scrollTop>0&&d.scrollTop===0&&b.top>=r.top-1&&b.bottom<=r.bottom+1&&Math.abs(h.top-d.getBoundingClientRect().top-1)<2;
  });
  assert(bottom,'Only the shared content must scroll; the header stays fixed and reset is reachable');
  assert(await page.locator('#closeSettings').isVisible());
  await page.keyboard.press('Escape');await checkSettingsLayout('preferencesMain');
  await page.locator('#openAbout').click();await checkSettingsLayout('aboutDialog',false);
  await page.locator('#closeAbout').click();await checkSettingsLayout('preferencesMain');
  await page.locator('#closeSettings').click();assert(!(await page.locator('#preferences').evaluate(e=>e.open)));
 }
 await page.setViewportSize({width:1280,height:900});
 console.log('Browser: one modal and one scroll owner in all settings pages at three viewport sizes PASS');
 await page.locator('#openSettings').click();
 assert(await page.locator('#preferences').evaluate(e=>e.open));
 // Exercise persistence and the no-driver fallback without assuming a GPU on CI.
 async function changeDevice(selector,value){
  const response=page.waitForResponse(r=>r.url().endsWith('/api/advanced-preferences')&&r.request().method()==='POST');
  if(typeof value==='boolean')await page.locator(selector).setChecked(value);
  else await page.locator(selector).selectOption(value);
  const r=await response;assert(r.ok());return r.json();
 }
 assert((await changeDevice('#glMode',true)).webgl);
 assert((await page.locator('#glStatus').textContent()).includes('WebGL 2'));
 assert.equal((await changeDevice('#encoderMode','h264_amf')).encoder,'h264_amf');
 assert.equal((await changeDevice('#cpuMode','quiet')).threads,'quiet');
 await changeDevice('#hardwareMode','cpu');
 assert(await page.locator('#encoderMode').isDisabled());
 assert.equal(await page.locator('#encoderMode').inputValue(),'cpu');
 await changeDevice('#hardwareMode','auto');
 assert.equal(await page.locator('#encoderMode').inputValue(),'h264_amf');
 await changeDevice('#encoderMode','auto');await changeDevice('#cpuMode','auto');await changeDevice('#glMode',false);
 console.log('Browser: graphics controls, CPU override and saved encoder PASS');
 await page.locator('#openShortcuts').click();assert.equal(await page.locator('#shortcutList button').count(),15);
 await page.locator('[data-shortcut="play"]').click();await page.keyboard.press('KeyM');assert((await page.locator('#shortcutStatus').textContent()).includes('занята'));
 await page.keyboard.press('KeyP');assert.equal(await page.locator('[data-shortcut="play"]').textContent(),'P');
 await page.locator('#resetShortcuts').click();assert.equal(await page.locator('[data-shortcut="play"]').textContent(),'Space');await page.locator('#closeShortcuts').click();
 await page.locator('#uiLanguage').selectOption('en');
 await page.locator('#uiTheme').selectOption('light');
 assert.equal(await page.locator('#openLib').textContent(),'Presets folder');
 assert.equal(await page.locator('[data-id="05-halo"] span').textContent(),'05 · Neon ring');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 await page.waitForFunction(async()=>{const p=(await (await fetch('/api/info')).json()).uiPreferences;return p.language==='en'&&p.theme==='light';});
 await page.reload();await page.locator('#catalog button[data-id="05-halo"]').waitFor({state:'attached'});
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.locator('#openSettings').click();await page.locator('#uiLanguage').selectOption('kk');
 assert.equal(await page.locator('#openLib').textContent(),'Пресеттер қалтасы');
 assert.equal(await page.locator('#export').textContent(),'Бейне жасау');
 await page.keyboard.press('Escape');assert(!(await page.locator('#preferences').evaluate(e=>e.open)));
 await page.locator('#openSettings').click();await page.locator('#uiLanguage').selectOption('ru');await page.locator('#uiTheme').selectOption('dark');
 await page.locator('#closeSettings').click();
 await page.waitForFunction(async()=>{const p=(await (await fetch('/api/info')).json()).uiPreferences;return p.language==='ru'&&p.theme==='dark';});
 for(const [token,query,status] of [['wrong','language=en&theme=light',403],[info.token,'language=xx&theme=light',400],[info.token,'language=ru&theme=blue',400],[info.token,'language=ru&language=en&theme=dark',400]]){
  const r=await fetch(base+'/api/ui-preferences?'+query,{method:'POST',headers:{'X-MVS-Token':token},body:''});assert.equal(r.status,status);
 }
 console.log('Browser: three languages, two themes, persisted preferences and invalid requests PASS');
 // The standalone source browser uses a prompt; the Windows host has a
 // native folder picker. Exercise choice, cancellation and reload here.
 await page.waitForFunction(()=>!document.getElementById('chooseOut').disabled);
 page.once('dialog',dialog=>dialog.accept(home));
 await page.locator('#chooseOut').click();
 await page.waitForFunction(path=>document.getElementById('outputPath').textContent===path,home);
 assert.equal(await page.locator('#openOut').getAttribute('title'),home);
 await page.reload();
 await page.waitForFunction(path=>document.getElementById('outputPath').textContent===path,home);
 page.once('dialog',dialog=>dialog.dismiss());
 await page.locator('#chooseOut').click();
 assert.equal(await page.locator('#outputPath').textContent(),home);
 page.once('dialog',dialog=>dialog.accept(info.output));
 await page.locator('#chooseOut').click();
 await page.waitForFunction(path=>document.getElementById('outputPath').textContent===path,info.output);
 assert.equal(await page.locator('#openOut').getAttribute('title'),info.output);
 console.log('Browser: destination choice, cancellation, reload and restore PASS');
 await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
 await page.waitForFunction(()=>document.getElementById('sceneName').textContent.includes('Неоновое кольцо'));
 await page.evaluate(()=>{window.__catalogThumb=document.querySelector('[data-id="05-halo"] canvas');});
 await openCategory(page,"04-club");await page.locator('#catalog button[data-id="04-club"]').click();
 await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
 assert(await page.evaluate(()=>window.__catalogThumb===document.querySelector('[data-id="05-halo"] canvas')));
 await page.locator('#aspect').selectOption('portrait');
 assert(await page.evaluate(()=>[...document.querySelectorAll('#catalog canvas')].every(c=>{
  const r=c.getBoundingClientRect();return c.width===135&&c.height===240&&(r.width===0||Math.abs(r.height/r.width-240/135)<.025);
 })));
 assert(await page.evaluate(()=>window.__catalogThumb===document.querySelector('[data-id="05-halo"] canvas')));
 await page.locator('#aspect').selectOption('landscape');
 assert(await page.evaluate(()=>[...document.querySelectorAll('#catalog canvas')].every(c=>{
  const r=c.getBoundingClientRect();return c.width===240&&c.height===135&&(r.width===0||Math.abs(r.height/r.width-135/240)<.025);
 })));
 for(const [aspect,w,h] of [['square',540,540],['social',540,675]]){
  await page.locator('#aspect').selectOption(aspect);
  assert.deepEqual(await page.locator('#preview').evaluate(c=>[c.width,c.height]),[w,h]);
 }
 await page.locator('#aspect').selectOption('landscape');
 await page.locator('#fps').selectOption('30');await page.locator('#videoQuality').selectOption('maximum');
 await page.waitForFunction(async()=>{const p=(await(await fetch('/api/info')).json()).outputSettings;return p.fps==='30'&&p.quality==='maximum';});
 await page.locator('#fps').selectOption('60');await page.locator('#videoQuality').selectOption('high');
 console.log('Browser: catalog thumbnails match selected aspect and retain canvas identity PASS');
 // A renderer throwing after an unbalanced save/transform must not leave
 // the preview or thumbnail context corrupted on the next render.
 await page.evaluate(()=>{
  window.__arcOriginal=CanvasRenderingContext2D.prototype.arc;
  window.__badCanvases=new Set();
  CanvasRenderingContext2D.prototype.arc=function(...args){
   const id=this.canvas.closest?.('button')?.dataset.id;
   const key=this.canvas.id==='preview'?'preview':id==='05-halo'?'thumbnail':null;
   if(key&&!window.__badCanvases.has(key)){
    window.__badCanvases.add(key);this.save();this.translate(100,200);this.globalAlpha=.2;
    throw Error('injected canvas state fault');
   }
   return window.__arcOriginal.apply(this,args);
  };
 });
 try{
  await page.locator('#aspect').selectOption('portrait');
  await page.waitForFunction(()=>window.__badCanvases.size===2);
  assert(await page.evaluate(()=>{
   const canvases=[document.querySelector('#preview'),document.querySelector('[data-id="05-halo"] canvas')];
   return canvases.every(c=>{const x=c.getContext('2d');return x.getTransform().isIdentity&&x.globalAlpha===1;});
  }));
  assert.match(await page.locator('#status').textContent(),/Ошибка предпросмотра/);
  assert.match(await page.locator('[data-id="05-halo"]').getAttribute('title'),/Ошибка миниатюры/);
 }finally{await page.evaluate(()=>{CanvasRenderingContext2D.prototype.arc=window.__arcOriginal;delete window.__arcOriginal;});}
 await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
 await page.waitForFunction(()=>!document.querySelector('[data-id="05-halo"]').hasAttribute('title'));
 assert(await page.evaluate(()=>document.querySelector('#preview').getContext('2d').getTransform().isIdentity));
 await page.locator('#aspect').selectOption('landscape');
 console.log('Browser: failed canvas context recovery and thumbnail retry PASS');

 // Check actual viewport height as well as width, including reduced CSS
 // client dimensions at Windows display scaling. Test export/progress state too.
 for(const [width,height] of [[640,450],[640,900],[800,550],[801,700],[900,600],[1024,768],[1280,900],[1920,1040],[2560,1440]]){
  await page.setViewportSize({width,height});
  for(const active of [false,true]){
   const result=await page.evaluate(active=>{
    const status=document.getElementById('status'),path=document.getElementById('outputPath'),cancel=document.getElementById('cancel'),progress=document.getElementById('progressBox');
    const saved=[status.textContent,path.textContent,cancel.hidden,progress.hidden];
    try{
     status.textContent='Длинное сообщение о состоянии '.repeat(20);
     path.textContent='C:/'+('длинная-папка/'.repeat(40));
     cancel.hidden=!active;progress.hidden=!active;
     const root=document.scrollingElement,workspace=document.querySelector('.workspace'),stage=document.getElementById('stage');
     const bounds=workspace.getBoundingClientRect();
     const ids=['#stage','#play','#seek','#volumeButton','#chooseMusic','#aspect','#res','#export','#chooseOut','#outputPath','#openOut','#status',...(active?['#cancel','#progressBox']:[])];
     const clipped=ids.filter(id=>{const r=document.querySelector(id).getBoundingClientRect();return r.left<bounds.left-.5||r.right>bounds.right+.5||r.top<bounds.top-.5||r.bottom>bounds.bottom+.5||r.bottom>innerHeight+.5||r.width<=0||r.height<=0;});
     return {clipped,root:[root.scrollWidth-root.clientWidth,root.scrollHeight-root.clientHeight],work:[workspace.scrollWidth-workspace.clientWidth,workspace.scrollHeight-workspace.clientHeight],stage:stage.clientHeight,scrollable:[...document.querySelectorAll('body,main,header,aside,.workspace,.stage,.settings,.catalog,.player,#status,#outputPath')].filter(el=>el.scrollHeight>el.clientHeight+1&&['auto','scroll'].includes(getComputedStyle(el).overflowY)).map(el=>el.id||el.tagName)};
    }finally{status.textContent=saved[0];path.textContent=saved[1];cancel.hidden=saved[2];progress.hidden=saved[3];}
   },active);
   assert.deepEqual(result.clipped,[],JSON.stringify({width,height,active,result}));
   assert(result.root.every(n=>n<=1)&&result.work.every(n=>n<=1)&&result.stage>32,JSON.stringify({width,height,active,result}));
   assert(result.scrollable.every(id=>id==='ASIDE'||id==='catalog'),JSON.stringify(result));
  }
 }
 await page.setViewportSize({width:1280,height:900});
 assert.equal(await page.locator('#rewind').count(),0);
 await page.locator('#volumeButton').click();
 assert(await page.locator('#volumePopup').isVisible());
 const slider=page.locator('#volumeSlider'),vbox=await slider.boundingBox();
 assert(vbox.height>vbox.width);
 const volume=()=>page.locator('#audio').evaluate(a=>a.volume);
 await page.mouse.click(vbox.x+vbox.width/2,vbox.y+vbox.height*.8);
 assert(await volume()<.5,'Click near bottom reduces volume immediately');
 const low=await volume();
 await page.mouse.move(vbox.x+vbox.width/2,vbox.y+vbox.height*.8);
 await page.mouse.down();
 await page.mouse.move(vbox.x+vbox.width/2,vbox.y+vbox.height*.15,{steps:10});
 await page.mouse.up();
 assert(await volume()>.65&&await volume()>low,'Dragging upwards increases volume');
 await slider.focus();await page.keyboard.press('Home');assert.equal(await volume(),0);
 assert.equal(await page.locator('#volumeButton').getAttribute('data-silent'),'true');
 await page.keyboard.press('End');assert.equal(await volume(),1);
 await page.keyboard.press('Escape');assert(!(await page.locator('#volumePopup').isVisible()));
 await page.locator('#volumeButton').click();await page.locator('.preview-title').click();
 assert(!(await page.locator('#volumePopup').isVisible()));
 console.log('Browser: viewport-fit controls, scroll boundaries and vertical preview volume PASS');
 // Keep the ordinary workflow on its existing page. The isolated UI regression
 // page uses the real server, stock presets and persistent profile.
 await page.waitForFunction(async()=> (await (await fetch('/api/info')).json()).previewVolume===100);
 const uiPage=await browser.newPage({viewport:{width:1300,height:810}});
 try{
  await uiPage.goto(base);
  await uiPage.waitForFunction(()=>!document.getElementById('snapshot').disabled);
  assert.equal(await uiPage.locator('#audio').evaluate(a=>a.volume),1,'Saved volume restored on a new page');
  await uiPage.locator('#volumeButton').click();
  await uiPage.locator('#volumeSlider').focus();await uiPage.keyboard.press('Home');
  await uiPage.waitForFunction(async()=> (await (await fetch('/api/info')).json()).previewVolume===0);
  await uiPage.locator('#volumeSlider').evaluate(e=>{e.value='50';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await uiPage.waitForFunction(async()=> (await (await fetch('/api/info')).json()).previewVolume===50);
  await uiPage.reload();await uiPage.waitForFunction(()=>!document.getElementById('snapshot').disabled);
  assert.equal(await uiPage.locator('#audio').evaluate(a=>a.volume),.5);
  assert.equal(await uiPage.locator('#volumeValue').textContent(),'50%');
  await uiPage.locator('#catalogAll').click();
  const scene=async id=>{await uiPage.locator('#catalog button[data-id="'+id+'"]').click();await uiPage.waitForFunction(id=>document.querySelector('#catalog button[data-id="'+id+'"]').getAttribute('aria-pressed')==='true'&&!document.getElementById('snapshot').disabled,id);};
  const geometry=()=>uiPage.evaluate(()=>Object.fromEntries(['#stage','#preview','.player','.settings','#catalog'].map(id=>{const r=document.querySelector(id).getBoundingClientRect();return [id,[r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10)];})));
  await scene('46-violet-tree');
  assert.deepEqual(await uiPage.locator('#fields input[data-field]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.field,n.value])),[['artist',''],['track','']]);
  const original=await geometry();
  await scene('45-beam-title');assert.deepEqual(await geometry(),original,'Preset switch must not shift the workspace or catalog');
  await scene('46-violet-tree');assert.deepEqual(await geometry(),original);
  const cardGeometry=await uiPage.locator('#catalogFlat .preset>span').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
  assert(cardGeometry.every(h=>Math.abs(h-cardGeometry[0])<.5),'All card captions reserve the same two lines');
  assert.deepEqual(await uiPage.locator('#aspect option').allTextContents(),['16:9 · YouTube','9:16 · Shorts','1:1 · Instagram','4:5 · Instagram']);
  const inset=()=>uiPage.locator('select:visible').evaluateAll(nodes=>nodes.every(n=>{const c=getComputedStyle(n);return c.appearance==='none'&&c.backgroundImage!=='none'&&c.backgroundPosition.includes('12px')&&parseFloat(c.paddingRight)>=30;}));
  assert(await inset(),'Native chevrons inset in all visible selects');
  await uiPage.locator('#openSettings').click();assert(await inset(),'Settings chevrons also inset');
  await uiPage.locator('#closeSettings').click();
  await uiPage.locator('#fields input[data-field="artist"]').fill('Әнші / Artist');
  await uiPage.locator('#newProject').click();
  assert(await uiPage.locator('#confirmDialog').evaluate(d=>{const r=d.getBoundingClientRect();return d.open&&Math.abs(r.x+(r.width/2)-innerWidth/2)<2&&Math.abs(r.y+(r.height/2)-innerHeight/2)<2&&getComputedStyle(d).backgroundColor===getComputedStyle(document.querySelector('#preferences')).backgroundColor;}));
  assert.equal(await uiPage.locator('#confirmCancel').evaluate(n=>n===document.activeElement),true);
  await uiPage.locator('#confirmCancel').click();assert.equal(await uiPage.locator('#fields input[data-field="artist"]').inputValue(),'Әнші / Artist');
  await uiPage.locator('#newProject').click();await uiPage.keyboard.press('Escape');assert.equal(await uiPage.locator('#fields input[data-field="artist"]').inputValue(),'Әнші / Artist');
  await uiPage.locator('#newProject').click();await uiPage.locator('#confirmAccept').click();
  await uiPage.waitForFunction(()=>document.getElementById('status').textContent==='Новая работа готова.'&&!document.getElementById('newProject').disabled);
  await scene('46-violet-tree');assert.equal(await uiPage.locator('#fields input[data-field="artist"]').inputValue(),'');
 }finally{await uiPage.close();}
 console.log('Browser: volume persistence including zero, stable catalog/preview, optional tree fields, format labels, inset selects and safe centered confirmation PASS');

 // The visible file controls are keyboard-operable buttons, not labels
 // pointing at hidden inputs. Capture the actual native chooser event.
 for(const [selector,key] of [['#chooseMusic','Enter'],['#fields button[aria-label^="Выбрать:"]','Enter']]){
  const chooser=page.waitForEvent('filechooser');
  await page.locator(selector).focus();await page.keyboard.press(key);
  const picked=await chooser;
  if(selector==='#chooseMusic'){
   assert.equal(await picked.element().getAttribute('id'),'music');
   const filter=await picked.element().getAttribute('accept');
   for(const ext of ['.mp3','.wav','.flac','.m4a','.ogg','.aac','.opus','.wma'])assert(filter.split(',').includes(ext));
   assert(!filter.includes('video/'));
  }
  await picked.setFiles([]);
 }
 // Cancelling a second photo chooser must not cancel the first in-flight image.
 await page.evaluate(()=>{
  const original=HTMLImageElement.prototype.decode;window.__photoOriginalDecode=original;
  window.__photoDecodeStarted=false;
  HTMLImageElement.prototype.decode=function(){
   const pending=original.call(this);
   if(!this.src.startsWith('blob:')||window.__photoDecodeStarted)return pending;
   window.__photoDecodeStarted=true;
   return pending.then(()=>new Promise(resolve=>window.__releasePhotoDecode=resolve));
  };
 });
 try{
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');x.fillStyle='#e15d21';x.fillRect(0,0,8,8);return c.toDataURL('image/png').split(',')[1];});
  await page.locator('#img_cover').setInputFiles({name:'cover.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(()=>typeof window.__releasePhotoDecode==='function');
  await page.locator('#img_cover').setInputFiles([]);
  // Re-clicking the active, ready scene must not cancel the pending photo.
  await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
  await page.evaluate(()=>{window.__releasePhotoDecode();});
  await page.waitForFunction(()=>document.querySelector('#fields .image-field img')?.getAttribute('src')?.startsWith('blob:'));
 }finally{
  await page.evaluate(()=>{window.__releasePhotoDecode?.();HTMLImageElement.prototype.decode=window.__photoOriginalDecode;delete window.__photoOriginalDecode;});
 }
 await page.locator('#fields button[aria-label^="Убрать:"]').click();
 await page.keyboard.press('Control+z');await page.waitForFunction(()=>document.querySelector('[data-photo-field="cover"]')?.naturalWidth===8);
 await page.keyboard.press('Control+Shift+z');await page.waitForFunction(()=>!document.querySelector('[data-photo-field="cover"]')?.hasAttribute('src'));
 await page.locator('[data-field="artist"]').fill('Әнші Ғажап');
 await page.locator('[data-field="track"]').fill('Тестовая песня');
 await page.keyboard.press('Control+z');await page.waitForFunction(()=>document.querySelector('[data-field="track"]').value!=='Тестовая песня');
 await page.keyboard.press('Control+Shift+z');await page.waitForFunction(()=>document.querySelector('[data-field="track"]').value==='Тестовая песня');
 // Exercise INPUT without CHANGE, while the audio clock is stationary.
 // Actual preview pixels must update within the next paint cycle for both
 // text fields, not merely the number printed next to a slider.
 const liveEdit=await page.evaluate(async()=>{
  const cv=document.getElementById('preview'),audio=document.getElementById('audio');
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const snapshot=()=>cv.toDataURL();
  const emit=(input,type)=>input.dispatchEvent(new Event(type,{bubbles:true}));
  const results=[];
  for(const field of ['artist','track']){
   for(const [key,value] of [['size',150],['x',32],['y',55],['opacity',0]]){
    const input=document.querySelector('[data-appearance-field="'+field+'"][data-appearance-key="'+key+'"]');
    const original=input.value;await paint();const before=snapshot(),clock=audio.currentTime;
    input.value=String(value);emit(input,'input');await paint();
    const changed=snapshot()!==before&&audio.currentTime===clock;
    input.value=original;emit(input,'input');await paint();
    const restored=snapshot()===before;emit(input,'change');
    results.push({field,key,changed,restored});
   }
  }
  return results;
 });
 assert(liveEdit.every(x=>x.changed&&x.restored),JSON.stringify(liveEdit));
 // A continuous multi-input gesture is a single undo/redo transaction.
 await page.locator('[data-appearance-field="track"][data-appearance-key="size"]').evaluate(el=>{
  for(const value of [110,130,150]){el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));}
  el.dispatchEvent(new Event('change',{bubbles:true}));
 });
 await page.locator('body').click({position:{x:4,y:4}});await page.keyboard.press('Control+z');
 await page.waitForFunction(()=>document.querySelector('[data-appearance-field="track"][data-appearance-key="size"]').value==='100');
 await page.keyboard.press('Control+Shift+z');
 await page.waitForFunction(()=>document.querySelector('[data-appearance-field="track"][data-appearance-key="size"]').value==='150');
 await page.keyboard.press('Control+z');
 await page.waitForFunction(()=>document.querySelector('[data-appearance-field="track"][data-appearance-key="size"]').value==='100');
 console.log('Browser: eight live text slider pixel updates before change, and single-gesture undo/redo PASS');
 const sr=24000,n=480400,duration=n/sr,wav=Buffer.alloc(44+n*2);
 wav.write('RIFF');wav.writeUInt32LE(36+n*2,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++){const t=i/sr;wav.writeInt16LE(Math.round(7000*Math.sin(t*2*Math.PI*75)*Math.exp(-(t%.5)*18)+1800*Math.sin(t*2*Math.PI*440)),44+i*2);}
 // Hold the first analysis write to verify the file chooser is locked for the worker lifetime.
 let releaseAnalysis,enteredAnalysis;
 const gate=new Promise(resolve=>releaseAnalysis=resolve);
 const entered=new Promise(resolve=>enteredAnalysis=resolve);
 let held=false;
 await page.route('**/api/audio/analysis/write?*',async route=>{if(!held){held=true;enteredAnalysis();await gate;}await route.continue();});
 const topMusicChooser=page.waitForEvent('filechooser');
 await page.locator('#chooseMusic').click();
 await (await topMusicChooser).setFiles({name:'smoke.wav',mimeType:'audio/wav',buffer:wav});
 try{await waitForGate(entered,'first audio analysis write');assert.equal(await page.locator('#music').isDisabled(),true);assert.equal(await page.locator('#chooseMusic').isDisabled(),true);assert.equal(await page.locator('#export').isDisabled(),true);}finally{releaseAnalysis();await page.unroute('**/api/audio/analysis/write?*');}
 // Fail immediately on the actual preparation error, rather than hiding it in a 60s timeout.
 await page.waitForFunction(()=>!document.getElementById('music').disabled,{},{timeout:60000});
 assert.match(await page.locator('#status').textContent(),/Музыка готова/);
 assert(await page.locator('#export').isEnabled());
 assert.equal(await page.locator('#music').isEnabled(),true);
 // A fully rendered paused frame must not repeatedly rewrite its clock.
 await page.waitForFunction(()=>document.getElementById('audio').paused);
 await page.evaluate(()=>{window.__clockWrites=0;window.__clockObserver=new MutationObserver(records=>window.__clockWrites+=records.length);window.__clockObserver.observe(document.getElementById('elapsed'),{childList:true,subtree:true,characterData:true});});
 await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>{window.__clockObserver.disconnect();return window.__clockWrites}),0);
 // Empty new file must not discard a successfully prepared song.
 await page.locator('#music').setInputFiles({name:'empty.wav',mimeType:'audio/wav',buffer:Buffer.alloc(0)});
 await page.waitForFunction(()=>document.getElementById('status').textContent==='Пустой аудиофайл');
 assert.equal(await page.locator('#export').isEnabled(),true);
 assert.equal(await page.locator('#trackFile').textContent(),'smoke.wav');
 // Nonempty invalid music must leave the prior source, analysis, seek and export intact.
 const oldSource=await page.locator('#audio').evaluate(el=>el.src);
 await page.locator('#music').setInputFiles({name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('invalid audio')});
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Предыдущая песня сохранена.'),{},{timeout:60000});
 assert.equal(await page.locator('#trackFile').textContent(),'smoke.wav');
 assert.equal(await page.locator('#audio').evaluate(el=>el.src),oldSource);
 assert.equal(await page.locator('#export').isEnabled(),true);
 // Real native preparation with a simulated unresponsive worker.
 await page.evaluate(()=>{
  window.__originalWorker=window.Worker;window.__originalTimer=window.setTimeout;
  window.__stalledWorkerTerminated=0;
  window.Worker=class {postMessage(){} terminate(){window.__stalledWorkerTerminated++;}};
  window.setTimeout=function(fn,ms,...args){return window.__originalTimer.call(this,fn,ms===120000?80:ms,...args);};
 });
 try{
  await page.locator('#music').setInputFiles({name:'worker-stall.wav',mimeType:'audio/wav',buffer:wav});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Обработчик музыки перестал отвечать'),{},{timeout:60000});
  assert.equal(await page.evaluate(()=>window.__stalledWorkerTerminated),1);
  assert.equal(await page.locator('#trackFile').textContent(),'smoke.wav');
  assert.equal(await page.locator('#audio').evaluate(el=>el.src),oldSource);
  assert(await page.locator('#export').isEnabled());
 }finally{await page.evaluate(()=>{window.Worker=window.__originalWorker;window.setTimeout=window.__originalTimer;delete window.__originalWorker;delete window.__originalTimer;});}
 console.log('Browser: stalled audio worker is terminated, previous song retained PASS');
 // Simulate a missing native preparation response without waiting 70 minutes.
 await page.evaluate(()=>{
  window.__prepareFetch=window.fetch;window.__prepareTimer=window.setTimeout;
  window.__prepareAborted=false;
  window.setTimeout=function(fn,ms,...args){return window.__prepareTimer.call(this,fn,ms===4200000?80:ms,...args);};
  window.fetch=function(input,opt){
   if(String(input).includes('/api/audio/prepare')){
    opt.signal.addEventListener('abort',()=>{window.__prepareAborted=true;},{once:true});
    return new Promise(()=>{});
   }
   return window.__prepareFetch.call(this,input,opt);
  };
 });
 try{
  await page.locator('#music').setInputFiles({name:'lost-reply.wav',mimeType:'audio/wav',buffer:wav});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Не получено подтверждение подготовки аудио'),{},{timeout:5000});
  assert(await page.evaluate(()=>window.__prepareAborted));
  assert.equal(await page.locator('#audio').evaluate(el=>el.src),oldSource);
  assert.equal(await page.locator('#trackFile').textContent(),'smoke.wav');
  assert(await page.locator('#export').isEnabled());assert(await page.locator('#music').isEnabled());
 }finally{await page.evaluate(()=>{window.fetch=window.__prepareFetch;window.setTimeout=window.__prepareTimer;delete window.__prepareFetch;delete window.__prepareTimer;});}
 console.log('Browser: missing native preparation reply restores controls and previous song PASS');
 // Fail allocation before the server encoder is started; export must unlock.
 await page.evaluate(()=>{
  window.__exportContext=HTMLCanvasElement.prototype.getContext;window.__exportContextFailed=false;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(type==='2d'&&!this.id&&args[0]?.alpha===false&&!window.__exportContextFailed){
    window.__exportContextFailed=true;return null;
   }
   return window.__exportContext.call(this,type,...args);
  };
 });
 try{
  await page.locator('#export').click();
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Не удалось создать холст экспорта'),{},{timeout:5000});
  assert(await page.evaluate(()=>window.__exportContextFailed));
  assert(await page.locator('#export').isEnabled());assert(await page.locator('#music').isEnabled());
  assert(await page.locator('#cancel').isHidden());
  assert.equal(readdirSync(info.output).filter(x=>x.endsWith('.mp4')).length,0);
 }finally{await page.evaluate(()=>{HTMLCanvasElement.prototype.getContext=window.__exportContext;delete window.__exportContext;});}
 console.log('Browser: export allocation failure restores UI before encoder startup PASS');

 await page.waitForFunction(()=>document.getElementById('audio').readyState>=2,{},{timeout:15000});
 await page.locator('#play').click();
 await page.waitForFunction(()=>document.getElementById('audio').currentTime>.20,{},{timeout:10000});
 // Probe the actual drawing calls during playback; a changing audio clock
 // alone cannot establish whether the text slider affected the frame.
 const livePlaying=await page.evaluate(async()=>{
  const cv=document.getElementById('preview'),ctx=cv.getContext('2d'),audio=document.getElementById('audio');
  const field=document.querySelector('[data-field="track"]'),input=document.querySelector('[data-appearance-field="track"][data-appearance-key="opacity"]');
  const oldText=field.value,oldOpacity=input.value,original=ctx.fillText;
  const marker='LIVEEDIT',emit=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
  let textCalls=0,otherCalls=0;
  ctx.fillText=function(text,...args){if(String(text)===marker)textCalls++;else otherCalls++;return original.call(this,text,...args);};
  const wait=async predicate=>{const until=performance.now()+5000;while(!predicate()){if(performance.now()>until)throw Error('Live playback paint timeout');await new Promise(requestAnimationFrame);}};
  try{
   field.value=marker;emit(field,'input');await wait(()=>textCalls>0);
   const clock=audio.currentTime;
   input.value='0';emit(input,'input');
   // Wait for a complete animation frame; the next real frame must draw
   // the other captions but not the fully transparent one.
   await new Promise(requestAnimationFrame);
   const hiddenText=textCalls,other=otherCalls;
   await wait(()=>otherCalls>other);
   const hidden=textCalls===hiddenText&&!audio.paused;
   input.value=oldOpacity;emit(input,'input');await wait(()=>textCalls>hiddenText);
   return {hidden,restored:!audio.paused&&audio.currentTime>=clock};
  }finally{ctx.fillText=original;input.value=oldOpacity;emit(input,'input');emit(input,'change');field.value=oldText;emit(field,'input');}
 });
 assert(livePlaying.hidden&&livePlaying.restored,JSON.stringify(livePlaying));
 console.log('Browser: live opacity changes during playback before change event, without pausing audio PASS');
 await page.locator('#play').click();
 await page.waitForFunction(()=>document.getElementById('audio').paused);
 await page.locator('#seek').evaluate(el=>{el.value='10.05';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>Math.abs(document.getElementById('audio').currentTime-10.05)<.08);
 await page.locator('#music').setInputFiles({name:'smoke-again.wav',mimeType:'audio/wav',buffer:wav});
 await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:60000});
 await page.locator('body').click({position:{x:4,y:4}});await page.keyboard.press('Control+z');
 await page.waitForFunction(()=>document.getElementById('trackFile').textContent==='smoke.wav'&&!document.getElementById('export').disabled,{},{timeout:60000});
 await page.keyboard.press('Control+Shift+z');await page.waitForFunction(()=>document.getElementById('trackFile').textContent==='smoke-again.wav'&&!document.getElementById('export').disabled,{},{timeout:60000});
 console.log('Browser: music replacement undo/redo with real reanalysis PASS');
 let failOld,enteredOld;
 const oldGate=new Promise(resolve=>failOld=resolve),oldEntered=new Promise(resolve=>enteredOld=resolve);
 await page.route('**/api/audio/analysis/read?*',async route=>{
  if(new URL(route.request().url()).searchParams.get('start')==='600'){
   enteredOld();await oldGate;await route.fulfill({status:500,body:'stale block'});return;
  }
  await route.continue();
 });
 try{
  await page.locator('#seek').evaluate(el=>{el.value='10.05';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await waitForGate(oldEntered,'obsolete analysis read');
  await page.locator('#seek').evaluate(el=>{el.value='0.2';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>Math.abs(document.getElementById('audio').currentTime-.2)<.03);
  const failed=page.waitForResponse(r=>r.status()===500&&r.url().includes('/api/audio/analysis/read?'));
  failOld();await failed;
  await page.locator('#play').click();
  await page.waitForFunction(()=>document.getElementById('audio').currentTime>.45&&!document.getElementById('audio').paused);
  assert(!/Не удалось прочитать музыкальный анализ/.test(await page.locator('#status').textContent()));
  await page.locator('#play').click();
 }finally{failOld();await page.unroute('**/api/audio/analysis/read?*');}

 // A current-block failure must hold playback until a successful retry.
 let releaseFirst,enterFirst,releaseRetry,enterRetry,attempts=0;
 const firstGate=new Promise(r=>releaseFirst=r),firstEntered=new Promise(r=>enterFirst=r);
 const retryGate=new Promise(r=>releaseRetry=r),retryEntered=new Promise(r=>enterRetry=r);
 await page.route('**/api/audio/analysis/read?*',async route=>{
  if(new URL(route.request().url()).searchParams.get('start')!=='600')return route.continue();
  attempts++;
  if(attempts===1){enterFirst();await firstGate;return route.fulfill({status:500,body:'temporary failure'});}
  enterRetry();await retryGate;return route.continue();
 });
 try{
  await page.locator('#seek').evaluate(el=>{el.value='10.05';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await waitForGate(firstEntered,'current analysis read');
  await page.locator('#play').click();
  assert.equal(await page.locator('#audio').evaluate(el=>el.paused),true);
  assert.equal(await page.locator('#play').isDisabled(),true);
  releaseFirst();
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Не удалось прочитать музыкальный анализ')&&!document.getElementById('play').disabled);
  await page.locator('#play').click();
  await waitForGate(retryEntered,'analysis retry');
  assert.equal(await page.locator('#audio').evaluate(el=>el.paused),true);
  assert.equal(await page.locator('#play').isDisabled(),true);
  releaseRetry();
  await page.waitForFunction(()=>!document.getElementById('audio').paused&&document.getElementById('audio').currentTime>10.1,{},{timeout:10000});
  await page.locator('#play').click();
  await page.waitForFunction(()=>document.getElementById('audio').paused);
 }finally{releaseFirst();releaseRetry();await page.unroute('**/api/audio/analysis/read?*');}

 // A delayed next block during real playback must pause the sound, then resume.
 await page.locator('#music').setInputFiles({name:'smoke-buffer.wav',mimeType:'audio/wav',buffer:wav});
 await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:60000});
 let bufferRelease,bufferEnter;
 const bufferGate=new Promise(r=>bufferRelease=r),bufferEntered=new Promise(r=>bufferEnter=r);
 await page.route('**/api/audio/analysis/read?*',async route=>{
  if(new URL(route.request().url()).searchParams.get('start')==='600'){bufferEnter();await bufferGate;}
  return route.continue();
 });
 try{
  await page.locator('#seek').evaluate(el=>{el.value='9.7';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await waitForGate(bufferEntered,'next analysis block');
  await page.waitForFunction(()=>!document.getElementById('audio').seeking);
  await page.locator('#play').click();
  await page.waitForFunction(()=>{const a=document.getElementById('audio');return a.paused&&a.currentTime>=9.96&&document.getElementById('play').disabled;},{},{timeout:15000});
  const heldTime=await page.locator('#audio').evaluate(el=>el.currentTime);
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#audio').evaluate(el=>el.currentTime),heldTime);
  bufferRelease();
  await page.waitForFunction(t=>{const a=document.getElementById('audio');return !a.paused&&a.currentTime>t+.1;},heldTime,{timeout:15000});
  await page.locator('#play').click();
  await page.waitForFunction(()=>document.getElementById('audio').paused);
 }finally{bufferRelease();await page.unroute('**/api/audio/analysis/read?*');}
 console.log('Browser: delayed analysis block holds and resumes sound at the matching frame PASS');

 // A scene switch cancels an outstanding play preparation without waiting for the HTTP timeout.
 await page.locator('#music').setInputFiles({name:'smoke-cancel-recovery.wav',mimeType:'audio/wav',buffer:wav});
 await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:60000});
 let releaseRecovery,enterRecovery;
 const recoveryGate=new Promise(r=>releaseRecovery=r),recoveryEntered=new Promise(r=>enterRecovery=r);
 await page.route('**/api/audio/analysis/read?*',async route=>{
  if(new URL(route.request().url()).searchParams.get('start')==='600'){enterRecovery();await recoveryGate;}
  return route.continue();
 });
 try{
  await page.locator('#seek').evaluate(el=>{el.value='10.1';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await waitForGate(recoveryEntered,'scene recovery read');
  await page.locator('#play').click();
  assert(await page.locator('#play').isDisabled());
  await openCategory(page,"04-club");await page.locator('#catalog button[data-id="04-club"]').click();
  await page.waitForFunction(()=>!document.getElementById('play').disabled,{},{timeout:5000});
  assert(await page.locator('#audio').evaluate(a=>a.paused));
 }finally{releaseRecovery();await page.unroute('**/api/audio/analysis/read?*');}
 await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
 await page.waitForFunction(()=>!document.getElementById('export').disabled);
 console.log('Browser: stale scene recovery does not lock player controls PASS');
 await page.locator('#aspect').selectOption('portrait');
 await page.locator('#res').selectOption('720');
 assert.equal(await page.locator('#preview').evaluate(el=>el.width<el.height),true);
 // Hold a frame upload and verify the real AbortSignal, then the next export.
 await page.evaluate(()=>{
  const original=window.fetch;window.__originalExportFetch=original;
  window.__frameUploadStarted=false;window.__frameUploadAborted=false;
  window.fetch=function(input,options){
   if(String(input).includes('/api/export/frames?')){
    window.__frameUploadStarted=true;
    return new Promise((resolve,reject)=>{
     const signal=options?.signal;
     const fail=()=>{window.__frameUploadAborted=true;reject(new DOMException('Aborted','AbortError'));};
     if(signal?.aborted)fail();else signal?.addEventListener('abort',fail,{once:true});
    });
   }
   return original.call(this,input,options);
  };
 });
 try{
  await page.locator('#export').click();
  await page.waitForFunction(()=>window.__frameUploadStarted,{},{timeout:30000});
  for(const selector of ['#chooseMusic','#refresh','#fields button[aria-label^="Выбрать:"]'])assert(await page.locator(selector).isDisabled());
  await page.locator('#cancel').click();
  await page.waitForFunction(()=>window.__frameUploadAborted&&!document.getElementById('export').disabled,{},{timeout:30000});
  assert.match(await page.locator('#status').textContent(),/Экспорт отменён/);
  assert.equal(readdirSync(info.output).filter(x=>x.endsWith('.mp4')).length,0);
 }finally{await page.evaluate(()=>{window.fetch=window.__originalExportFetch;delete window.__originalExportFetch;});}
 // A photo decode with no completion callback must be cancellable by removal,
 // without waiting for the decoder or leaving export disabled.
 await page.evaluate(()=>{
  window.__savedDecode=HTMLImageElement.prototype.decode;window.__photoStalled=false;
  HTMLImageElement.prototype.decode=function(){
   if(!this.src.startsWith('blob:'))return window.__savedDecode.call(this);
   window.__photoStalled=true;
   return new Promise(resolve=>window.__finishStalledPhoto=resolve);
  };
 });
 try{
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=8;return c.toDataURL('image/png').split(',')[1];});
  await page.locator('#img_cover').setInputFiles({name:'stalled.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(()=>window.__photoStalled);
  assert(await page.locator('#export').isDisabled());
  await page.locator('#fields button[aria-label^="Убрать:"]').click();
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:5000});
  await page.evaluate(()=>window.__finishStalledPhoto());
  assert.equal(await page.locator('#fields .image-field img').getAttribute('src'),null);
 }finally{await page.evaluate(()=>{window.__finishStalledPhoto?.();HTMLImageElement.prototype.decode=window.__savedDecode;delete window.__savedDecode;});}
 // A lost Canvas encoder callback must not keep the cancel button locked.
 await page.evaluate(()=>{
  window.__savedToBlob=HTMLCanvasElement.prototype.toBlob;window.__frameBlobStalled=false;
  HTMLCanvasElement.prototype.toBlob=function(callback,type,...args){
   if(type==='image/jpeg'){window.__frameBlobStalled=true;window.__lateBlob=callback;return;}
   return window.__savedToBlob.call(this,callback,type,...args);
  };
 });
 try{
  await page.locator('#export').click();
  await page.waitForFunction(()=>window.__frameBlobStalled,{},{timeout:30000});
  await page.locator('#cancel').click();
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:30000});
  assert.match(await page.locator('#status').textContent(),/Экспорт отменён/);
  await page.evaluate(()=>window.__lateBlob?.(new Blob(['late frame'],{type:'image/jpeg'})));
  assert.equal(readdirSync(info.output).filter(x=>x.endsWith('.mp4')).length,0);
 }finally{await page.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=window.__savedToBlob;delete window.__savedToBlob;});}
 console.log('Browser: stalled photo removal and stalled frame cancellation restore export controls PASS');
 // Extend the real browser path without repeating the earlier fault-injection cases.
 // Distinct tone after 40 s makes late audio integrity independently observable.
 const longSamples=sr*60+400,longDuration=longSamples/sr,longWav=Buffer.alloc(44+longSamples*2);
 wav.copy(longWav,0,0,44);longWav.writeUInt32LE(longWav.length-8,4);longWav.writeUInt32LE(longWav.length-44,40);
 for(let i=0;i<longSamples;i++){const t=i/sr,hz=t<40?440:880;longWav.writeInt16LE(Math.round(7000*Math.sin(t*2*Math.PI*75)*Math.exp(-(t%.5)*18)+4500*Math.sin(t*2*Math.PI*hz)),44+i*2);}
 await page.locator('#music').setInputFiles({name:'long-song.wav',mimeType:'audio/wav',buffer:longWav});
 await page.waitForFunction(()=>!document.getElementById('music').disabled,{},{timeout:120000});
 assert.match(await page.locator('#status').textContent(),/Музыка готова/);
 assert(await page.locator('#export').isEnabled());
 await page.locator('#seek').evaluate(el=>{el.value='45.25';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForFunction(()=>{const a=document.getElementById('audio');return !a.seeking&&Math.abs(a.currentTime-45.25)<.08;},{},{timeout:20000});
 const exportStarted=performance.now();
 let lastEvent=exportStarted,lastAdvance=exportStarted,finishing=false,phase='waiting for start',sentFrames=0,acceptedFrames=0,lastStatus=null,lastFailure=null;
 const exportActions=new Set(['/api/export/start','/api/export/frames','/api/export/finish','/api/export/cancel']);
 function recordExportRequest(request){
  const url=new URL(request.url());
  if(!exportActions.has(url.pathname))return;
  phase=url.pathname.slice('/api/export/'.length);
  if(phase==='frames')sentFrames=Number(url.searchParams.get('start'))+Number(url.searchParams.get('count'));
  if(phase==='finish'&&acceptedFrames===3601&&!finishing){finishing=true;lastAdvance=performance.now();}
  lastEvent=performance.now();
 }
 function recordExportResponse(response){
  const url=new URL(response.url());
  if(!exportActions.has(url.pathname))return;
  if(url.pathname==='/api/export/frames'&&response.ok()){
   const next=Number(url.searchParams.get('start'))+Number(url.searchParams.get('count'));
   if(next>acceptedFrames&&next<=3601){acceptedFrames=next;lastAdvance=performance.now();}
  }
  lastStatus=response.status();
  lastEvent=performance.now();
 }
 function recordExportFailure(request){
  if(!exportActions.has(new URL(request.url()).pathname))return;
  lastFailure=request.failure()?.errorText;
  lastEvent=performance.now();
 }
 function reportExportProgress(){
  const now=performance.now();
  console.log('Browser 3601-frame export progress',JSON.stringify({
   seconds:Math.round((now-exportStarted)/1000),phase,sentFrames,acceptedFrames,lastStatus,lastFailure,
   secondsSinceLastEvent:Math.round((now-lastEvent)/1000)
  }));
 }
 page.on('request',recordExportRequest);
 page.on('response',recordExportResponse);
 page.on('requestfailed',recordExportFailure);
 const progressTimer=setInterval(reportExportProgress,30000);
 try{
  const startRequest=page.waitForRequest(r=>new URL(r.url()).pathname==='/api/export/start');
  await page.locator('#export').click();
  const sent=await startRequest;assert(new URL(sent.url()).searchParams.get('audio_session'));assert.equal(sent.postDataBuffer()?.length??0,0);
  // Poll in bounded intervals so only successful new frame acknowledgements
  // (not requests, failed responses or heartbeats) extend the inactivity budget.
  for(;;){
   const now=performance.now(),failure=exportDeadlineError({started:exportStarted,advanced:lastAdvance,finishing,now});
   if(failure)throw Error(failure+'; accepted '+acceptedFrames+'/3601; phase '+phase);
   try{
    await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Видео сохранено:')||document.getElementById('status').classList.contains('error'),{},{timeout:Math.max(1,Math.min(10000,HARD_LIMIT_MS-(now-exportStarted)))});
    break;
   }catch(e){if(e.name!=='TimeoutError')throw e;}
  }
  assert.equal(acceptedFrames,3601,'Every frame must have been acknowledged');
  assert.match(await page.locator('#status').textContent(),/^Видео сохранено:/);
 }finally{
  clearInterval(progressTimer);
  page.off('request',recordExportRequest);
  page.off('response',recordExportResponse);
  page.off('requestfailed',recordExportFailure);
  reportExportProgress();
 }
 const files=readdirSync(info.output).filter(x=>x.endsWith('.mp4'));assert.equal(files.length,1);
 const p=JSON.parse(runMedia('ffprobe',['-v','error','-show_streams','-show_format','-of','json',join(info.output,files[0])]));
 const v=p.streams.find(x=>x.codec_type==='video'),a=p.streams.find(x=>x.codec_type==='audio');
 assert.equal(v.width,720);assert.equal(v.height,1280);assert.equal(v.codec_name,'h264');assert.equal(v.r_frame_rate,'60/1');assert.equal(+v.nb_frames,3601);assert.equal(a.codec_name,'aac');assert(Math.abs(+p.format.duration-longDuration)<.08);assert.deepEqual(errors,[]);
 {
  const longMovie=join(info.output,files[0]);
  function toneAt(time,hz){
   const pcm=runMedia('ffmpeg',['-v','error','-ss',String(time),'-i',longMovie,'-t','0.25','-vn','-ac','1','-ar','24000','-f','s16le','pipe:1']);
   assert(pcm.length>=10000);let re=0,im=0;for(let i=0;i<pcm.length/2;i++){const v=pcm.readInt16LE(i*2),angle=2*Math.PI*hz*i/sr;re+=v*Math.cos(angle);im+=v*Math.sin(angle);}return Math.hypot(re,im)/(pcm.length/2);
  }
  assert(toneAt(10,440)>4*toneAt(10,880));assert(toneAt(45,880)>4*toneAt(45,440));
  const imageAt=time=>runMedia('ffmpeg',['-v','error','-ss',String(time),'-i',longMovie,'-frames:v','1','-vf','scale=64:64','-pix_fmt','rgb24','-f','rawvideo','pipe:1']);
  const early=imageAt(10.05),late=imageAt(45.25);assert.equal(early.length,64*64*3);assert.equal(late.length,early.length);assert(!early.equals(late));
 }
 console.log('Browser: full 3601-frame cached-source export, early/late audio and distinct video, H264/AAC 60 FPS PASS');
 const video=join(home,'loop.webm'),presetFile=join(home,'video-loop.mvpreset');
 runMedia('ffmpeg',['-v','error','-f','lavfi','-i','color=c=red:s=160x90:r=30:d=0.3','-f','lavfi','-i','color=c=blue:s=160x90:r=30:d=0.3','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0','-c:v','libvpx','-pix_fmt','yuv420p',video]);
 const manifest={version:1,id:'video-loop-test',name:'Video loop test',scene:'layers',assets:['loop.webm'],texts:[{id:'track',label:'Название',default:'Video loop test'}],images:[{id:'toString',label:'Фото вместо видео'}],layers:[{type:'video',field:'toString',asset:'loop.webm',w:1,h:1,fit:'cover'}]};
 runMedia(process.env.PYTHON||'python',['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],"w"); z.writestr("manifest.json",sys.argv[2]); z.write(sys.argv[3],"loop.webm"); z.close()',presetFile,JSON.stringify(manifest),video]);
 // Existing .mvpreset packages in the library remain supported after the import UI is removed.
 copyFileSync(presetFile,join(info.folder,'video-loop.mvpreset'));
 await page.locator('#refresh').click();await page.locator('#catalog button[data-id="video-loop-test"]').waitFor({state:'attached'});
 await openCategory(page,"05-halo");await page.locator('#catalog button[data-id="05-halo"]').click();
 await page.waitForFunction(()=>!document.getElementById('export').disabled);
 await page.locator('#seek').evaluate(el=>{el.value='2';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#play').click();
 await page.waitForFunction(()=>!document.getElementById('audio').paused);
 let releaseScene;
 const sceneGate=new Promise(r=>releaseScene=r);
 const sceneRoute=/\/asset\/video-loop-test\/loop\.webm(?:\?|$)/;
 await page.route(sceneRoute,async route=>{await sceneGate;return route.continue();});
 try{
  const requested=page.waitForRequest(sceneRoute);
  await openCategory(page,"video-loop-test");await page.locator('#catalog button[data-id="video-loop-test"]').click();
  await requested;
  await page.waitForFunction(()=>document.getElementById('audio').paused);
  const held=await page.locator('#audio').evaluate(a=>a.currentTime);
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#audio').evaluate(a=>a.currentTime),held);
  releaseScene();
  await page.waitForFunction(t=>{const a=document.getElementById('audio');return !a.paused&&a.currentTime>t+.05;},held,{timeout:20000});
  await page.locator('#play').click();
  await page.waitForFunction(()=>document.getElementById('audio').paused);
 }finally{releaseScene();await page.unroute(sceneRoute);}
 console.log('Browser: scene switching holds clock until new frame is ready PASS');
 await openCategory(page,"video-loop-test");await page.locator('#catalog button[data-id="video-loop-test"]').click();
 await page.waitForFunction(()=>!document.getElementById('export').disabled);
 await page.locator('#refresh').click();
 await page.waitForFunction(()=>!document.getElementById('export').disabled);
 const short=Buffer.from(wav.subarray(0,44+Math.round(sr*.8)*2));short.writeUInt32LE(short.length-8,4);short.writeUInt32LE(short.length-44,40);
 await page.locator('#music').setInputFiles({name:'video-test.wav',mimeType:'audio/wav',buffer:short});
 await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:60000});
 await page.locator('#aspect').selectOption('landscape');
 await page.locator('#seek').evaluate(el=>{el.value='0.28';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>{const c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return p[0]>p[2]+80;},{},{timeout:15000});
 await page.waitForFunction(()=>Math.abs(document.getElementById('audio').currentTime-.28)<.01&&!document.getElementById('audio').seeking);
 await page.locator('#seek').evaluate(el=>{el.value='0.32';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>{const c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return p[2]>p[0]+80;},{},{timeout:15000});
 await page.locator('#seek').evaluate(el=>{el.value='0.4';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>{const c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return p[2]>p[0]+80;},{},{timeout:15000});
 await page.locator('#export').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Видео сохранено:')||document.getElementById('status').classList.contains('error'),{},{timeout:180000});
 assert.match(await page.locator('#status').textContent(),/^Видео сохранено:/);
 const output=readdirSync(info.output).filter(x=>x.endsWith('.mp4')&&!files.includes(x));assert.equal(output.length,1);
 const movie=join(info.output,output[0]);
 for(const [time,blue] of [[.1,false],[.4,true],[.7,false]]){
   const rgb=runMedia('ffmpeg',['-v','error','-ss',String(time),'-i',movie,'-frames:v','1','-vf','scale=1:1','-pix_fmt','rgb24','-f','rawvideo','pipe:1']);
   assert.equal(rgb.length,3);assert(blue?rgb[2]>rgb[0]+80:rgb[0]>rgb[2]+80,'Wrong video frame at '+time);
 }
 assert.deepEqual(errors,[]);
 console.log('Browser: external local video background, seek, looping and real MP4 frames PASS');
 // While playing, do not draw a video whose native seek has not yet
 // completed. Watch only real preview draws, not thumbnail/export draws.
 await page.evaluate(()=>{
  window.__previewDrawImage=CanvasRenderingContext2D.prototype.drawImage;
  window.__previewVideoDraws=0;window.__previewStaleDraws=0;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(this.canvas.id==='preview'&&image instanceof HTMLVideoElement){
    window.__previewVideoDraws++;
    if(image.seeking||image.readyState<2)window.__previewStaleDraws++;
   }
   return window.__previewDrawImage.call(this,image,...args);
  };
 });
 try{
  await page.locator('#seek').focus();await page.keyboard.press('Home');
  await page.locator('#play').click();
  await page.waitForFunction(()=>window.__previewVideoDraws>=2,{},{timeout:15000});
  await page.waitForFunction(()=>document.getElementById('audio').paused,{},{timeout:15000});
  assert.equal(await page.evaluate(()=>window.__previewStaleDraws),0);
 }finally{await page.evaluate(()=>{CanvasRenderingContext2D.prototype.drawImage=window.__previewDrawImage;delete window.__previewDrawImage;});}
 console.log('Browser: playing video never draws a still-seeking decoder PASS');

 const editField=page.locator('[data-field="track"]');
 await editField.fill('Әнші — мой текст');
 const revision={...manifest,assets:['loop.webm','unused.webm','portrait.webm'],layers:[{...manifest.layers[0],portrait:{asset:'portrait.webm'}}],texts:[{id:'track',label:'Название',default:'Changed default'},{id:'newtext',label:'Новая строка',default:'Новый текст'},{id:'multiline',label:'Подпись',default:'Әнші\nРусский\nEnglish'}]};
 const mediaRequests=[];page.on('request',req=>{if(req.url().includes('/asset/video-loop-test/'))mediaRequests.push(new URL(req.url()).pathname);});
 const installed=join(info.folder,'video-loop.mvpreset');
 function replacePreset(){runMedia(process.env.PYTHON||'python',['-c','import sys,zipfile,os; p=sys.argv[1]; z=zipfile.ZipFile(p+".pending","w"); z.writestr("manifest.json",sys.argv[2]); z.write(sys.argv[3],"loop.webm"); z.write(sys.argv[3],"unused.webm"); z.write(sys.argv[3],"portrait.webm"); z.close(); os.replace(p+".pending",p)',installed,JSON.stringify(revision),video]);}
 replacePreset();
 await page.locator('#refresh').click();
 await page.waitForFunction(()=>document.querySelector('[data-field="newtext"]')?.value==='Новый текст'&&!document.getElementById('export').disabled);
 assert.equal(await editField.inputValue(),'Әнші — мой текст');
 assert(mediaRequests.some(p=>p.endsWith('/portrait.webm')));assert(!mediaRequests.some(p=>p.endsWith('/unused.webm')));
 const multiline=page.locator('[data-field="multiline"]');
 assert.equal(await multiline.evaluate(e=>e.tagName),'TEXTAREA');
 assert.equal(await multiline.inputValue(),'Әнші\nРусский\nEnglish');
 assert.equal(await editField.evaluate(e=>e.tagName),'INPUT');
 await multiline.fill('  Әнші\nРусский\nEnglish  ');
 revision.texts[1].default='Обновлённый текст';
 replacePreset();
 await page.locator('#refresh').click();
 await page.waitForFunction(()=>document.querySelector('[data-field="newtext"]')?.value==='Обновлённый текст'&&!document.getElementById('export').disabled);
 assert.equal(await editField.inputValue(),'Әнші — мой текст');
 assert.equal(await multiline.inputValue(),'  Әнші\nРусский\nEnglish  ');
 assert.deepEqual(errors,[]);
 console.log('Browser: live preset revision preserves edits and updates untouched defaults PASS');
 // Two preloaded video assets are intentionally retained; only the visible one
 // participates in seek/recovery and the fixed-time export.
 await page.evaluate(()=>{
  const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
  window.__videoSeekDescriptor=d;window.__videoSeeks=[];window.__videoMedia=new Map();
  Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{...d,set(t){
   if(this instanceof HTMLVideoElement){const path=new URL(this.currentSrc||this.src,location.href).pathname;window.__videoSeeks.push(path);window.__videoMedia.set(path,this);}
   return d.set.call(this,t);
  }});
 });
 try{
  for(const [aspect,time,file] of [['landscape',.15,'loop.webm'],['portrait',.4,'portrait.webm']]){
   await page.locator('#aspect').selectOption(aspect);
   // Establish a different decoded position before recording target seeks.
   // A correct already-positioned source need not call the native setter.
   const seek=async t=>page.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}));},t);
   const waitFrame=async t=>page.waitForFunction(({time,file})=>{
    const a=document.getElementById('audio'),c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
    const media=[...window.__videoMedia].find(([path])=>path.endsWith('/'+file))?.[1];
    return !a.seeking&&Math.abs(a.currentTime-time)<.01&&media&&!media.seeking&&media.readyState>=2&&Math.abs(media.currentTime-time)<.003&&(time>.3?p[2]>p[0]+80:p[0]>p[2]+80);
   },{time:t,file},{timeout:15000});
   try{
    await seek(.07);await waitFrame(.07);
    await page.evaluate(()=>window.__videoSeeks.length=0);
    await seek(time);await waitFrame(time);
    const seeks=await page.evaluate(()=>window.__videoSeeks);
    assert(seeks.length>0&&seeks.every(x=>x.endsWith('/'+file)));
   }catch(error){
    console.error('Orientation seek diagnostics',aspect,await page.evaluate(()=>({clock:document.getElementById('audio').currentTime,seeks:window.__videoSeeks,media:[...window.__videoMedia].map(([path,v])=>({path,time:v.currentTime,ready:v.readyState,seeking:v.seeking,error:v.error?.code})),status:document.getElementById('status').textContent,pixel:(()=>{const c=document.getElementById('preview');return Array.from(c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data);})()})));
    throw error;
   }
  }
  await page.evaluate(()=>window.__videoSeeks.length=0);
  await page.locator('#export').click();
  await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Видео сохранено:')||document.getElementById('status').classList.contains('error'),{},{timeout:180000});
  assert.match(await page.locator('#status').textContent(),/^Видео сохранено:/);
  const seeks=await page.evaluate(()=>window.__videoSeeks);assert(seeks.length>0&&seeks.every(x=>x.endsWith('/portrait.webm')));
 }finally{
  await page.evaluate(()=>{Object.defineProperty(HTMLMediaElement.prototype,'currentTime',window.__videoSeekDescriptor);delete window.__videoSeekDescriptor;delete window.__videoSeeks;delete window.__videoMedia;});
  await page.locator('#aspect').selectOption('landscape');
 }
 console.log('Browser: active orientation alone seeks video in preview and export PASS');
 // Changing the canvas format during playback holds the clock until the
 // matching video frame is prepared, and resumes at that position.
 const orientationAudio=Buffer.from(wav.subarray(0,44+sr*4*2));orientationAudio.writeUInt32LE(orientationAudio.length-8,4);orientationAudio.writeUInt32LE(orientationAudio.length-44,40);
 await page.locator('#music').setInputFiles({name:'orientation-test.wav',mimeType:'audio/wav',buffer:orientationAudio});
 await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:60000});
 await page.locator('#seek').evaluate(el=>{el.value='.12';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#play').click();
 await page.waitForFunction(()=>!document.getElementById('audio').paused);
 await page.evaluate(()=>{
  const a=document.getElementById('audio'),native=a.play.bind(a);
  window.__orientationResume=[];window.__orientationOriginalPlay=a.play;
  a.play=function(){const c=document.getElementById('preview');window.__orientationResume.push({portrait:c.width<c.height,seeking:a.seeking});return native();};
 });
 await page.locator('#aspect').selectOption('portrait');
 await page.waitForFunction(()=>window.__orientationResume.length===1&&!document.getElementById('audio').paused,{},{timeout:15000});
 assert.deepEqual(await page.evaluate(()=>window.__orientationResume),[{portrait:true,seeking:false}]);
 await page.locator('#play').click();
 await page.waitForFunction(()=>document.getElementById('audio').paused);
 await page.locator('#aspect').selectOption('landscape');
 await page.evaluate(()=>{document.getElementById('audio').play=window.__orientationOriginalPlay;delete window.__orientationOriginalPlay;delete window.__orientationResume;});
 console.log('Browser: playback resumes after changing orientation PASS');
 // A real drag holds audio through all input events; only change
 // requests resume, after the target video frame has been decoded.
 await page.locator('#seek').evaluate(el=>{el.value='.10';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#play').click();
 await page.waitForFunction(()=>!document.getElementById('audio').paused);
 await page.evaluate(()=>{
  const a=document.getElementById('audio'),native=a.play.bind(a);window.__dragPlay=a.play;window.__dragResumes=[];
  a.play=function(){const c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;window.__dragResumes.push({position:a.currentTime,seeking:a.seeking,blue:p[2]>p[0]+80,red:p[0]>p[2]+80});return native();};
  const slider=document.getElementById('seek');slider.value='.2';slider.dispatchEvent(new Event('input',{bubbles:true}));slider.value='.4';slider.dispatchEvent(new Event('input',{bubbles:true}));
 });
 await page.waitForFunction(()=>document.getElementById('audio').paused&&!document.getElementById('audio').seeking);
 assert.equal(await page.evaluate(()=>window.__dragResumes.length),0);
 await page.locator('#seek').evaluate(el=>el.dispatchEvent(new Event('change',{bubbles:true})));
 await page.waitForFunction(()=>window.__dragResumes.length===1&&!document.getElementById('audio').paused,{},{timeout:15000});
 let resumedSeek=await page.evaluate(()=>window.__dragResumes[0]);assert(resumedSeek.blue&&!resumedSeek.seeking&&Math.abs(resumedSeek.position-.4)<.01);
 await page.locator('#seek').focus();await page.keyboard.press('Home');
 await page.waitForFunction(()=>window.__dragResumes.length===2&&!document.getElementById('audio').paused,{},{timeout:15000});
 resumedSeek=await page.evaluate(()=>window.__dragResumes[1]);assert(resumedSeek.red&&!resumedSeek.seeking&&resumedSeek.position<.01);
 await page.locator('#play').click();await page.waitForFunction(()=>document.getElementById('audio').paused);
 await page.evaluate(()=>{document.getElementById('audio').play=window.__dragPlay;delete window.__dragPlay;delete window.__dragResumes;});
 console.log('Browser: seek drag and keyboard Home resume only with current decoded frame PASS');



 // Force one native play failure and inspect the actual frame before resume.
 await page.locator('#seek').evaluate(el=>{el.value='0.28';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>{const a=document.getElementById('audio'),c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return !a.seeking&&Math.abs(a.currentTime-.28)<.01&&p[0]>p[2]+80;});
 await page.evaluate(()=>{
  const a=document.getElementById('audio'),native=a.play.bind(a);let first=true;window.__compatiblePlay=[];
  a.play=function(){if(first){first=false;return Promise.reject(new DOMException('test decoder failure','NotSupportedError'));}
   const c=document.getElementById('preview'),p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
   window.__compatiblePlay.push({position:a.currentTime,red:p[0]>p[2]+80});return native();};
 });
 await page.locator('#play').click();
 await page.waitForFunction(()=>window.__compatiblePlay.length>0,{},{timeout:30000});
 const resumed=await page.evaluate(()=>window.__compatiblePlay[0]);assert(resumed.red);assert(Math.abs(resumed.position-.28)<.03);
 await page.waitForFunction(()=>!document.getElementById('play').disabled);
 assert.equal(await page.locator('#export').isEnabled(),true);
 assert.deepEqual(errors,[]);
 console.log('Browser: compatible audio resumes only after preparing current video frame PASS');
 await page.evaluate(()=>document.getElementById('audio').pause());
 await page.waitForFunction(()=>document.getElementById('audio').paused);
 // Start while a real seek is outstanding; play may only be called after seeked.
 await page.evaluate(()=>{
  const a=document.getElementById('audio'),previous=a.play.bind(a);
  window.__playWhileSeeking=[];
  a.play=function(){window.__playWhileSeeking.push(a.seeking);return previous();};
  a.currentTime=.4;document.getElementById('play').click();
 });
 await page.waitForFunction(()=>window.__playWhileSeeking.length>0,{},{timeout:15000});
 assert.deepEqual(await page.evaluate(()=>window.__playWhileSeeking),[false]);
 assert.deepEqual(errors,[]);
 console.log('Browser: play waits for audio seek completion PASS');

 // A slow accelerando can span fewer than 10 BPM and still be measured.
 const driftFrames=19*60,driftSamples=19*sr,driftWav=Buffer.alloc(44+driftSamples*2),beats=[];
 wav.copy(driftWav,0,0,44);
 driftWav.writeUInt32LE(driftWav.length-8,4);
 driftWav.writeUInt32LE(driftSamples*2,40);
 for(let frame=25;frame<driftFrames-18;frame+=Math.round(68-11*frame/driftFrames))beats.push(frame);
 let beatIndex=0;
 for(let i=0;i<driftSamples;i++){
  const time=i/sr;
  while(beatIndex+1<beats.length&&time>=beats[beatIndex+1]/60)beatIndex++;
  const elapsed=time-beats[beatIndex]/60;
  const kick=elapsed>=0&&elapsed<.065?.65*Math.sin(2*Math.PI*70*elapsed)*Math.exp(-elapsed*50):0;
  driftWav.writeInt16LE(Math.round(32767*(.04*Math.sin(2*Math.PI*330*time)+kick)),44+i*2);
 }
 await page.locator('#music').setInputFiles({name:'short-accelerando.wav',mimeType:'audio/wav',buffer:driftWav});
 await page.waitForFunction(()=>!document.getElementById('music').disabled,{},{timeout:60000});
 const driftStatus=await page.locator('#status').textContent();
 const driftRange=driftStatus.match(/Музыка готова · Темп меняется: около (\d+)–(\d+) BPM/);
 assert(driftRange,driftStatus);
 const lowTempo=Number(driftRange[1]),highTempo=Number(driftRange[2]);
 assert(lowTempo>=52&&lowTempo<=55&&highTempo>=60&&highTempo<=64,driftStatus);
 const displayedChange=highTempo-lowTempo;
 assert(displayedChange>0&&displayedChange<10,driftStatus);
 assert.deepEqual(errors,[]);
 console.log('Browser: short-track measured tempo range through native disk analysis PASS');

 // The local decoder must work even if the audio output device cannot open.
 const fallbackPage=await browser.newPage(),fallbackErrors=[];
 fallbackPage.on('pageerror',error=>fallbackErrors.push(error.message));
 try{
  await fallbackPage.route('**/api/info',async route=>{
   const response=await route.fetch();
   await route.fulfill({response,json:{...await response.json(),audioDecode:false}});
  });
  await fallbackPage.addInitScript(()=>{
   const NativeWorker=window.Worker;
   window.AudioContext=class {constructor(){throw new DOMException('Unavailable output device','NotSupportedError');}};
   window.Worker=class extends NativeWorker {
    postMessage(data,transfer){
     if(data.samples){
      const {samples,rate}=data;
      const magnitude=hz=>{
       let re=0,im=0;const length=rate/4;
       for(let i=0;i<length;i++){
        const v=samples[rate/2+i],angle=2*Math.PI*hz*i/rate;
        re+=v*Math.cos(angle);im+=v*Math.sin(angle);
       }
       return 2*Math.hypot(re,im)/length;
      };
      window.__decodedAudio={rate,samples:samples.length,signal:magnitude(440),alias:magnitude(9000)};
     }
     return super.postMessage(data,transfer);
    }
   };
  });
  const inputRate=48000,stereoSamples=inputRate*2,stereo=Buffer.alloc(44+stereoSamples*4);
  wav.copy(stereo,0,0,44);
  stereo.writeUInt32LE(stereo.length-8,4);stereo.writeUInt16LE(2,22);stereo.writeUInt32LE(inputRate,24);
  stereo.writeUInt32LE(inputRate*4,28);stereo.writeUInt16LE(4,32);stereo.writeUInt32LE(stereoSamples*4,40);
  for(let i=0;i<stereoSamples;i++){
   const t=i/inputRate,v=Math.round(32767*(.25*Math.sin(2*Math.PI*440*t)+.15*Math.sin(2*Math.PI*15000*t)));
   stereo.writeInt16LE(v,44+i*4);stereo.writeInt16LE(-v,46+i*4);
  }
  await fallbackPage.goto(base);
  await fallbackPage.locator('#catalog button[data-id="05-halo"]').waitFor({state:'attached'});
  await fallbackPage.locator('#music').setInputFiles({name:'native-decoder-unavailable.wav',mimeType:'audio/wav',buffer:stereo});
  await fallbackPage.waitForFunction(()=>!document.getElementById('music').disabled,{},{timeout:30000});
  assert.match(await fallbackPage.locator('#status').textContent(),/Музыка готова/);
  const result=await fallbackPage.evaluate(()=>window.__decodedAudio);
  assert.equal(result.rate,24000);assert.equal(result.samples,48000);
  assert(result.signal>.18&&result.alias<.01,JSON.stringify(result));
  // A stalled local file read or decoder must preserve the previous song.
  const previousSource=await fallbackPage.locator('#audio').getAttribute('src');
  const previousTrack=await fallbackPage.locator('#trackFile').textContent();
  assert(previousSource&&previousTrack==='native-decoder-unavailable.wav');
  for(const mode of ['read','decode']){
   await fallbackPage.evaluate(mode=>{
    const read=Blob.prototype.arrayBuffer,decode=OfflineAudioContext.prototype.decodeAudioData,timer=window.setTimeout;
    const probe=window.__localAudioProbe={read,decode,timer,hit:false,resolve:null,decodeCalls:0};
    const stall=()=>{probe.hit=true;return new Promise(resolve=>{probe.resolve=resolve;});};
    Blob.prototype.arrayBuffer=function(){if(mode==='read'&&this instanceof File&&this.name==='stalled-local.wav')return stall();return read.call(this);};
    OfflineAudioContext.prototype.decodeAudioData=function(...args){probe.decodeCalls++;return mode==='decode'?stall():decode.apply(this,args);};
    window.setTimeout=function(fn,ms,...args){return timer.call(window,fn,ms===(mode==='read'?120000:300000)&&String(fn).includes('Ресурс не отвечает')?50:ms,...args);};
   },mode);
   try{
    await fallbackPage.locator('#music').setInputFiles({name:'stalled-local.wav',mimeType:'audio/wav',buffer:stereo});
    await fallbackPage.waitForFunction(()=>window.__localAudioProbe.hit&&!document.getElementById('music').disabled,{},{timeout:10000});
    assert.match(await fallbackPage.locator('#status').textContent(),/Не удалось открыть аудио: Ресурс не отвечает.*Предыдущая песня сохранена/);
    assert.equal(await fallbackPage.locator('#audio').getAttribute('src'),previousSource);
    assert.equal(await fallbackPage.locator('#trackFile').textContent(),previousTrack);
    await fallbackPage.evaluate(async mode=>{const p=window.__localAudioProbe;p.resolve(mode==='read'?new ArrayBuffer(0):null);await Promise.resolve();await Promise.resolve();},mode);
    assert.equal(await fallbackPage.evaluate(()=>window.__localAudioProbe.decodeCalls),mode==='read'?0:1);
    assert.equal(await fallbackPage.locator('#audio').getAttribute('src'),previousSource);
   }finally{await fallbackPage.evaluate(()=>{const p=window.__localAudioProbe;Blob.prototype.arrayBuffer=p.read;OfflineAudioContext.prototype.decodeAudioData=p.decode;window.setTimeout=p.timer;delete window.__localAudioProbe;});}
  }
  await fallbackPage.locator('#music').setInputFiles({name:'local-retry.wav',mimeType:'audio/wav',buffer:stereo});
  await fallbackPage.waitForFunction(()=>!document.getElementById('music').disabled&&document.getElementById('trackFile').textContent==='local-retry.wav',{},{timeout:30000});
  assert.match(await fallbackPage.locator('#status').textContent(),/Музыка готова/);
  assert.notEqual(await fallbackPage.locator('#audio').getAttribute('src'),previousSource);
  console.log('Local audio read/decode deadlines: old song preserved, late callbacks ignored, actual retry PASS');
  // The same lock that disables the seek slider must guard keyboard seeking.
  await fallbackPage.waitForFunction(()=>{const a=document.getElementById('audio');return Number.isFinite(a.duration)&&a.duration>1&&!a.seeking&&!document.getElementById('snapshot').disabled;});
  await fallbackPage.evaluate(()=>{document.getElementById('audio').currentTime=.2;});
  await fallbackPage.waitForFunction(()=>!document.getElementById('audio').seeking);
  await fallbackPage.evaluate(()=>{
   const read=Blob.prototype.text;
   const probe=window.__seekLockProbe={read,hit:false,reject:null};
   Blob.prototype.text=function(){if(this.size===13){probe.hit=true;return new Promise((resolve,reject)=>{probe.reject=reject;});}return read.call(this);};
  });
  try{
   await fallbackPage.locator('#projectFile').setInputFiles({name:'seek-lock.sonoproject',mimeType:'application/octet-stream',buffer:projectFile});
   await fallbackPage.locator('#confirmAccept').click();
   await fallbackPage.waitForFunction(()=>window.__seekLockProbe.hit&&document.getElementById('seek').disabled,{},{timeout:5000});
   const lockedSeek=await fallbackPage.evaluate(()=>{
    const a=document.getElementById('audio'),before=a.currentTime;
    for(const key of ['ArrowRight','ArrowLeft'])document.dispatchEvent(new KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true}));
    return {before,after:a.currentTime};
   });
   assert.equal(lockedSeek.after,lockedSeek.before);
   await fallbackPage.evaluate(()=>window.__seekLockProbe.reject(Error('injected project read failure')));
   await fallbackPage.waitForFunction(()=>!document.getElementById('seek').disabled,{},{timeout:5000});
   const unlockedSeek=await fallbackPage.evaluate(()=>{const a=document.getElementById('audio'),before=a.currentTime;document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true,cancelable:true}));return {before,after:a.currentTime};});
   assert(unlockedSeek.after>unlockedSeek.before);
  }finally{await fallbackPage.evaluate(()=>{const p=window.__seekLockProbe;Blob.prototype.text=p.read;delete window.__seekLockProbe;});}
  console.log('Keyboard seeking follows project lock and resumes on failure PASS');
  // Reuse this isolated page for a font timeout and actual retry.
  await fallbackPage.waitForFunction(()=>!document.getElementById('snapshot').disabled);
  const fontSelect=fallbackPage.locator('#fields select[data-appearance-key="font"]').first();
  const fontId=await fontSelect.locator('option').evaluateAll(options=>options.find(o=>!['original','bad-script','oswald','notoserifdisplay'].includes(o.value))?.value);
  assert(fontId);
  const initialFont=await fontSelect.inputValue();
  await fallbackPage.evaluate(()=>{
   const load=FontFace.prototype.load,timer=window.setTimeout;
   window.__fontProbe={load,timer,face:null,resolve:null};
   FontFace.prototype.load=function(){window.__fontProbe.face=this;return new Promise(resolve=>{window.__fontProbe.resolve=resolve;});};
   window.setTimeout=function(fn,ms,...args){return timer.call(window,fn,ms===15000&&String(fn).includes('Ресурс не отвечает')?50:ms,...args);};
  });
  try{
   await fontSelect.selectOption(fontId);
   await fallbackPage.waitForFunction(()=>window.__fontProbe.face&&!document.querySelector('#fields select[data-appearance-key="font"]').disabled,{},{timeout:5000});
   assert.equal(await fontSelect.inputValue(),initialFont);
   assert.match(await fallbackPage.locator('#status').textContent(),/Не удалось загрузить шрифт/);
   assert(await fallbackPage.evaluate(async()=>{const p=window.__fontProbe;p.resolve(p.face);await Promise.resolve();return !document.fonts.has(p.face);}));
  }finally{await fallbackPage.evaluate(()=>{const p=window.__fontProbe;FontFace.prototype.load=p.load;window.setTimeout=p.timer;delete window.__fontProbe;});}
  await fontSelect.selectOption(fontId);
  await fallbackPage.waitForFunction(id=>!document.querySelector('#fields select[data-appearance-key="font"]').disabled&&[...document.fonts].some(f=>f.family==='SonoFont-'+id&&f.status==='loaded'),fontId,{timeout:20000});
  assert.equal(await fontSelect.inputValue(),fontId);
  console.log('Custom font timeout: UI unlocked, late font not registered, actual retry PASS');
  assert.deepEqual(fallbackErrors,[]);
 }finally{await fallbackPage.close();}
 console.log('Browser: local stereo analysis works without the output device and suppresses aliasing PASS');
}finally{try{if(browser)await browser.close();}finally{await child.stop();rmSync(home,{recursive:true,force:true});}}
