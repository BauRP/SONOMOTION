globalThis.self=globalThis;globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startTestServer} from './test_server_process.mjs';
import {NEW_SCENES,collectionLevels,COLLECTION_TILES,SAKURA_INK_REGIONS,PROJECTOR_LIGHT_REGIONS,WOLF_FROST_REGIONS,DRAGON_CRYSTAL_REGIONS,PLANET_MAGMA_REGIONS,KATANA_OPTIC_REGIONS,KATANA_BLADE_EDGE,MOONLIGHT_REGIONS,MOON_RIDGE,SILK_OPTIC_REGIONS,SAMURAI_WAVE_REGIONS,SAMURAI_FIELD_REGIONS,VIOLET_OPTIC_REGIONS,VIOLET_FACE,LAKE_OPTIC_REGIONS,LAKE_LAYOUT,DECK_OPTIC_REGIONS,DECK_LAYOUT,COUPE_OPTIC_REGIONS,COUPE_LAYOUT,RAIN_REGIONS,ROSE_REGIONS} from '../web/new_scenes.js';
import {EXPANSION_COUNTS} from '../web/expansion_scenes.js';
import {TILE_BOUNDS} from '../web/expansion_tiles.js';
import {render,emptySignal,desertPulseHistory,APPEARANCE} from '../web/engine.js';
import {createHash} from 'node:crypto';
const home=mkdtempSync(join(tmpdir(),'sono-collection-')),child=startTestServer(home);
const raw=c=>Buffer.from(c.getImageData(0,0,c.canvas.width,c.canvas.height).data);
const digest=b=>createHash('sha256').update(b).digest('hex');
function delta(a,b){let d=0;for(let i=0;i<a.length;i+=4)d+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);return d/(a.length*.75);}
const quiet=emptySignal(),loud={...emptySignal(),bass:.8,mid:.6,high:.7,energy:.8,beat:.9,bands:Float32Array.from({length:64},(_,i)=>.18+.6*Math.sin(i*.26)**2)};
const band=k=>{const a=emptySignal();a.bands[k]=.9;return a;};
assert.equal(NEW_SCENES.length,35);
assert(new Set(NEW_SCENES.map(s=>s.id)).size===35&&new Set(NEW_SCENES.map(s=>s.scene)).size===35);
assert(collectionLevels(quiet).every(v=>v===0));
for(let j=0;j<64;j++){const L=collectionLevels(band(j));assert.equal(L.filter(v=>v>0).length,1);assert(L[j]>0);}
const history={n:100,stride:71,frames:new Float32Array(7100)};history.frames[30*71+70]=.9;history.frames[65*71+65]=.8;
assert.equal(desertPulseHistory(history,99/60).length,2);assert.equal(desertPulseHistory(history,8/60).length,0);
const accents={...history,frames:new Float32Array(7100)};
for(const f of [9,35,62])accents.frames[f*71+70]=1;
accents.frames[9*71+67]=1;accents.frames[35*71+66]=1;accents.frames[62*71+64]=.9;
assert.deepEqual(desertPulseHistory(accents,99/60).map(e=>Math.round(e.age*60)),[37]);
const splitBlock={...accents,frameOffset:70,n:30,frames:accents.frames.slice(70*71)};
assert.deepEqual(desertPulseHistory(splitBlock,29/60,accents),desertPulseHistory(accents,99/60));
const sustained={...history,frames:new Float32Array(7100)};
for(let f=10;f<100;f++)sustained.frames[f*71+65]=.84;
for(const f of [30,60,90])sustained.frames[f*71+70]=.93;
assert.deepEqual(desertPulseHistory(sustained,99/60).map(e=>Math.round(e.age*60)),[9,39,69,89]);
const only=process.argv.find(a=>a.startsWith('--scene='))?.slice(8);
if(only)assert(NEW_SCENES.some(e=>e.id===only),'Unknown collection preset '+only);
let frames=0,assets=0,totalBytes=0,timing=[];
try{
 const base=await child.ready,api=await(await fetch(base+'/api/presets')).json();
 assert.equal(api.errors.length,0);assert.equal(api.presets.length,115);
 for(const e of NEW_SCENES.filter(e=>(!only||e.id===only)&&(!process.argv.includes('--expansion')||Number(e.id.slice(0,2))>=62))){
  const p=api.presets.find(p=>p.id===e.id);assert(p&&p.scene===e.scene);assert.deepEqual(p.assets,e.scene==='neonWanderer'?[...e.assets,'wanderer.glb']:e.assets);
  const media={};for(const n of p.assets){
   const response=await fetch(base+'/asset/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(n)+'?rev='+encodeURIComponent(p._revision));
   assert(response.ok,n+' HTTP');const bytes=Buffer.from(await response.arrayBuffer());assert(bytes.length>100,n+' empty asset');assets++;totalBytes+=bytes.length;
   if(n==='wanderer.glb'){
    const {loadModel3D}=await import('../web/model3d.js');
    media[n]=await loadModel3D(new Uint8Array(bytes).buffer);continue;
   }
   const a=await loadImage(bytes);assert(a.width>2&&a.height>2&&a.width<=2048&&a.height<=2048,n+' invalid dimensions');media[n]=a;
   if(!/-bg\.webp$|-floor\.webp$|-water\.webp$|-portrait\.webp$|-poster\.webp$/.test(n)){
    const c=new Canvas(a.width,a.height),g=c.getContext('2d');g.drawImage(a,0,0);const b=raw(g);let opaque=0,transparent=0,green=0;
    for(let i=0;i<b.length;i+=4){if(b[i+3]>32){opaque++;if(b[i+1]-Math.max(b[i],b[i+2])>95&&b[i+1]>170)green++;}else transparent++;}
    const part=n.slice(e.id.length+1,-5),layout=COLLECTION_TILES[part];
    if(layout){const [cols,defaultCount]=layout,count=part==='petals'&&e.id==='61-crimson-rose'?5:defaultCount,cell=a.width/cols;
     assert(Number.isInteger(cell)&&a.height===Math.ceil(count/cols)*cell,n+' invalid tile layout');const unique=new Set();
     for(let i=0;i<count;i++){const pixels=g.getImageData(i%cols*cell,Math.floor(i/cols)*cell,cell,cell).data;let coverage=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>40)coverage++;assert(coverage>60,n+' blank tile '+i);unique.add(digest(Buffer.from(pixels)));}
     assert.equal(unique.size,count,n+' repeated tiles');
    }
    const bounds=TILE_BOUNDS[e.id]?.[part];if(bounds){
     assert.equal(bounds.length,EXPANSION_COUNTS[e.id][part],n+' expected tile count');const unique=new Set();
     for(const [x,y,w,h] of bounds){assert(x>=0&&y>=0&&w>1&&h>1&&x+w<=a.width&&y+h<=a.height,n+' tile out of bounds');const pixels=g.getImageData(x,y,w,h).data;let coverage=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>40)coverage++;assert(coverage>60,n+' empty independent sprite');unique.add(digest(Buffer.from(pixels)));}
     assert.equal(unique.size,bounds.length,n+' duplicated sprite');
    }
    assert(opaque>5&&transparent>0,n+' invalid transparent cutout');assert(green<=Math.max(2,opaque*.003),n+' chroma residue '+green);
   }
  }
  if(e.scene==='inkSakura'||e.scene==='filmProjector'||e.scene==='moonWolf'||e.scene==='iceDragon'||e.scene==='shatteredWorld'||e.scene==='sakuraKatana'||e.scene==='moonMountains'||e.scene==='silkEcho'||e.scene==='inkSamurai'||e.scene==='violetHeadphones'||e.scene==='lanternLake'||e.scene==='djDeck'||e.scene==='neonCoupe'){
   const ink=e.scene==='inkSakura',wolf=e.scene==='moonWolf',dragon=e.scene==='iceDragon',planet=e.scene==='shatteredWorld',katana=e.scene==='sakuraKatana',moon=e.scene==='moonMountains',silk=e.scene==='silkEcho',samurai=e.scene==='inkSamurai',violet=e.scene==='violetHeadphones',lake=e.scene==='lanternLake',deck=e.scene==='djDeck',coupe=e.scene==='neonCoupe',art=media[e.id+(ink?'-ink-art.webp':wolf?'-frost-art.webp':dragon?'-crystal-art.webp':planet?'-magma-art.webp':katana?'-optics.webp':moon?'-moonlight.webp':silk?'-silk-optics.webp':samurai?'-ink-wave.webp':violet?'-violet-optics.webp':lake?'-lake-optics.webp':deck?'-deck-optics.webp':coupe?'-coupe-optics.webp':'-light-art.webp')],c=new Canvas(art.width,art.height),g=c.getContext('2d');g.drawImage(art,0,0);
   const regions=ink?[...SAKURA_INK_REGIONS.swashes,...SAKURA_INK_REGIONS.marks,SAKURA_INK_REGIONS.sun,SAKURA_INK_REGIONS.seal,...SAKURA_INK_REGIONS.drops]:wolf?[...WOLF_FROST_REGIONS.spikes,...WOLF_FROST_REGIONS.mist]:dragon?DRAGON_CRYSTAL_REGIONS:planet?[...PLANET_MAGMA_REGIONS.jets,...PLANET_MAGMA_REGIONS.cracks]:katana?[...KATANA_OPTIC_REGIONS.rays,...KATANA_OPTIC_REGIONS.streaks]:moon?[...MOONLIGHT_REGIONS.rays,...MOONLIGHT_REGIONS.ripples]:silk?[...SILK_OPTIC_REGIONS.rings,...SILK_OPTIC_REGIONS.needles]:samurai?[...SAMURAI_WAVE_REGIONS.marks,...SAMURAI_WAVE_REGIONS.smears]:violet?[...VIOLET_OPTIC_REGIONS.rays,...VIOLET_OPTIC_REGIONS.trails]:lake?[...LAKE_OPTIC_REGIONS.rays,...LAKE_OPTIC_REGIONS.ripples]:deck?[...DECK_OPTIC_REGIONS.columns,...DECK_OPTIC_REGIONS.halos]:coupe?[...COUPE_OPTIC_REGIONS.rays,...COUPE_OPTIC_REGIONS.ripples]:[PROJECTOR_LIGHT_REGIONS.beam,...PROJECTOR_LIGHT_REGIONS.columns,...PROJECTOR_LIGHT_REGIONS.dust],unique=new Set();
   for(const [x,y,w,h] of regions){
    assert(x>=0&&y>=0&&x+w<=art.width&&y+h<=art.height,'Ink sprite outside texture');
    const b=g.getImageData(x,y,w,h).data;let pigment=0;
    for(let j=3;j<b.length;j+=4)if(b[j]>40)pigment++;
    assert(pigment>20,'Empty ink stroke');unique.add(digest(Buffer.from(b)));
   }
   assert.equal(unique.size,regions.length,'Duplicate ink sprite');
  }
  if(e.scene==='sakuraKatana'){const blade=media[e.id+'-hero.webp'],c=new Canvas(blade.width,blade.height),g=c.getContext('2d');g.drawImage(blade,0,0);
   assert.equal(blade.width,1536);assert.equal(blade.height,1024);
   for(const [x,top,bottom] of KATANA_BLADE_EDGE)assert(g.getImageData(x,Math.round((top+bottom)/2),1,1).data[3]>215,'Blade spectrum registration not on opaque steel');
  }
  if(e.scene==='moonMountains'){for(const {shore,points} of Object.values(MOON_RIDGE)){assert(shore>.55&&shore<.82);assert(points[0][0]===0&&points.at(-1)[0]===1);for(let i=1;i<points.length;i++)assert(points[i][0]>points[i-1][0]&&points[i][1]<shore);}}
  if(e.scene==='inkSamurai'){const a=media[e.id+'-ink-field.webp'],c=new Canvas(a.width,a.height),g=c.getContext('2d');g.drawImage(a,0,0);const unique=new Set();for(const [x,y,w,h] of [...SAMURAI_FIELD_REGIONS.reeds,...SAMURAI_FIELD_REGIONS.birds]){assert(x>=0&&y>=0&&x+w<=a.width&&y+h<=a.height);const pix=g.getImageData(x,y,w,h).data;let covered=0;for(let i=3;i<pix.length;i+=4)if(pix[i]>40)covered++;assert(covered>40,'missing grass/bird');unique.add(digest(Buffer.from(pix)));}assert.equal(unique.size,12);}
  if(e.scene==='rainWindow'||e.scene==='crimsonRose'){
   for(const [part,regions,count] of e.scene==='crimsonRose'?[['rose-optics',[...ROSE_REGIONS.shafts,...ROSE_REGIONS.stars],15]]:[['beads',RAIN_REGIONS.beads,12],['rain-optics',[...RAIN_REGIONS.shafts,...RAIN_REGIONS.reflections],15]]){
    const img=media[e.id+'-'+part+'.webp'],ctx=new Canvas(img.width,img.height).getContext('2d'),hashes=new Set();
    ctx.drawImage(img,0,0);
    for(const [x,y,w,h] of regions){
     assert(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height);
     const b=ctx.getImageData(x,y,w,h).data;
     assert(b.some((v,i)=>i%4===3&&v>80),part+' empty');
     hashes.add(digest(Buffer.from(b)));
    }
    assert.equal(hashes.size,count,part+' missing or repeated texture');
   }
  }
  const m=Object.fromEntries(p.texts.map(f=>[f.id,f.default]));
  for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
   const c=new Canvas(w,h),g=c.getContext('2d');
   const frame=(s,t,im=media)=>{render(g,p,m,s,t,w,h,im);frames++;return raw(g);};
   const a=frame(quiet,1.2),b=frame(loud,1.2);assert(delta(a,b)>.015,e.id+' no musical response '+w+'x'+h);
   const c2=frame(quiet,2.1);
   if(e.scene==='neonPiano')assert.equal(digest(a),digest(c2),'Keys moved in silence');
   else assert(delta(a,c2)>.006,e.id+' no autonomous motion '+w+'x'+h);
   assert.equal(digest(frame(loud,1.2)),digest(b),e.id+' seek reproducibility');
   const lows=frame(band(5),1.2),mids=frame(band(30),1.2),highs=frame(band(61),1.2);
   assert(delta(a,lows)>.001&&delta(a,mids)>.001&&delta(a,highs)>.001,e.id+' missing frequency response '+w+'x'+h+' '+[delta(a,lows),delta(a,mids),delta(a,highs)].join('/'));
   assert.notEqual(digest(lows),digest(mids));assert.notEqual(digest(mids),digest(highs));
   // Independently authored source image must materially contribute to the frame.
   const missing={...media};delete missing[e.id+'-bg.webp'];if(w<h*.90){delete missing[e.id+'-portrait.webp'];delete missing[e.id+'-medium-portrait.webp'];}assert(delta(a,frame(quiet,1.2,missing))>.7,e.id+' background not actually used');
   const without={...media};
   const primary=e.scene==='pigmentTide'?'figure':e.scene==='lanternLake'?'lake-optics':e.parts.includes('lights')?'lights':e.parts.find(x=>x!=='bg'&&x!=='floor'&&x!=='water');
   delete without[e.id+'-'+primary+'.webp'];assert(delta(a,frame(quiet,1.2,without))>.008,e.id+' primary art not actually used');
   for(const part of e.parts.filter(x=>COLLECTION_TILES[x]||EXPANSION_COUNTS[e.id]?.[x])){
    const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];
    // At rest the brush sits behind the white cap. Check the extended strokes on an active spectrum.
    const brush=(e.scene==='pigmentTide'&&part==='brush')||(e.scene==='neonPiano'&&part==='atlas');
    const contribution=delta(brush?b:a,frame(brush?loud:quiet,1.2,omitted));
    assert(contribution>(brush ? .008 : .001),e.id+' '+part+' not actually drawn '+w+'x'+h+' '+contribution);
   }
   if(w<h*.90&&e.parts.includes('portrait')){const omitted={...media};delete omitted[e.id+(e.scene==='moonMountains'&&w/h>=.72?'-medium-portrait.webp':'-portrait.webp')];assert(delta(a,frame(quiet,1.2,omitted))>.7,e.id+' portrait art not actually used');}
   if(e.scene==='inkSakura'||e.scene==='filmProjector'){
    for(const part of (e.scene==='inkSakura'?['ink-art','hero','branch','flower','sprigs','petals']:['light-art','hero','reel'])){
     const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];
     assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');
    }
    for(const key of ['track','artist']){
     const original=m[key];m[APPEARANCE]={text:{[key]:{opacity:0}}};const hidden=frame(loud,1.2);
     assert(delta(b,hidden)>.001,e.id+' '+key+' opacity ignored');delete m[APPEARANCE];m[key]=original;
    }
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   // Inspect the actual source-to-canvas transform while the head turns.
   // Probe only the slice containing the tip, not the transparent image border.
   if(e.scene==='moonWolf'||e.scene==='iceDragon'){
    const hero=media[e.id+'-hero.webp'],draw=g.drawImage;
    const markers=e.scene==='moonWolf'?[[420,4],[579,197]]:[[110,9],[278,4],[525,166]];
    let seen=0;
    g.drawImage=function(image,...args){
     if(image===hero&&args.length===8){
      const [sx,sy,sw,sh,x,y,dw,dh]=args,m=this.getTransform();
      for(const [px,py] of markers){
       const v=py/400*hero.height;
       if(v<sy||v>=sy+sh)continue;
       const dx=x+(px/600*hero.width-sx)*dw/sw,dy=y+(v-sy)*dh/sh;
       const xx=m.a*dx+m.c*dy+m.e,yy=m.b*dx+m.d*dy+m.f;
       assert(xx>0&&xx<w&&yy>0&&yy<h,e.id+' clipped feature '+px+','+py+' at '+w+'x'+h+' '+xx+','+yy);
       seen++;
      }
     }
     return draw.call(this,image,...args);
    };
    try{
     for(const time of [0,2.1,5.4,8.9,12.6,15.9,21.1])frame(quiet,time);
     assert(seen>=markers.length*7);
    }finally{g.drawImage=draw;}
   }
   if(e.scene==='moonWolf'||e.scene==='iceDragon'){
    for(const part of (e.scene==='moonWolf'?['hero','detail','frost-art','forest']:['hero','detail','detail2','detail3','detail4','crystal-art'])){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='shatteredWorld'){
    for(const part of ['hero','fragment','fragment2','fragment3','fragment4','rocks','debris','magma-art','crack-mask']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='sakuraKatana'){
    for(const part of ['hero','floor','branch','flower','flower2','flower3','petal','petal2','optics']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='moonMountains'){
    for(const part of ['moonlight','cloud','cloud2','cloud3','cloud4','water']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    const omitted={...media};delete omitted[e.id+'-moonlight.webp'];const noLight=frame(loud,1.2,omitted),split=w*4*Math.floor(h*.76);assert(delta(b.subarray(0,split),noLight.subarray(0,split))>.001,e.id+' sky light is missing');assert(delta(b.subarray(split),noLight.subarray(split))>.001,e.id+' water reflection is missing');
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='silkEcho'){
    for(const part of ['hero','ribbon','ribbon2','ribbon3','ribbon4','silk-optics']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='inkSamurai'){
    for(const part of ['hero','cloak','cloak2','ink-wave','ink-field']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='violetHeadphones'){
    for(const part of ['hero','hair','hair2','hair3','hair4','logo','violet-optics']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='lanternLake'){
    for(const part of ['lake-optics','branch','branch2','branch3','branch4','flower','water','petals','sprigs']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    const omitted={...media};delete omitted[e.id+'-lake-optics.webp'];const noLight=frame(loud,1.2,omitted),split=w*4*Math.floor(h*.74);assert(delta(b.subarray(0,split),noLight.subarray(0,split))>.001,e.id+' sky light is missing');assert(delta(b.subarray(split),noLight.subarray(split))>.001,e.id+' water reflection is missing');
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='djDeck'){
    for(const part of ['deck-optics','hero','wheel','wheel2','controls','knob','fader']){const omitted={...media};delete omitted[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,omitted))>.001,e.id+' '+part+' does not contribute');}
    assert.equal(DECK_LAYOUT.wheels.length,2);assert(DECK_LAYOUT.buttons.length>=8);assert(DECK_LAYOUT.knobs.length>=4);assert(DECK_LAYOUT.faders.length>=2);
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='neonCoupe'){
    const omitted={...media};for(const part of e.parts.filter(n=>n.startsWith('window-mask')))delete omitted[e.id+'-'+part+'.webp'];assert(delta(a,frame(quiet,1.2,omitted))>.003,e.id+' window-mask layers not drawn');
    for(const part of ['hero','lamp','lamp2','floor','building','building2','building3','building4','coupe-optics','sun']){const miss={...media};delete miss[e.id+'-'+part+'.webp'];assert(delta(b,frame(loud,1.2,miss))>.001,e.id+' '+part+' does not contribute');}
    assert.equal(COUPE_LAYOUT.lamps.length,2);assert.equal(COUPE_LAYOUT.wheels.length,3);
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='rainWindow'){
    for(const part of ['beads','rain-optics','lights','floor']){
     const miss={...media};delete miss[e.id+'-'+part+'.webp'];const result=frame(loud,1.2,miss);
     assert(delta(b,result)>.001,part+' absent');
     if(part==='rain-optics'){const start=4*w*Math.floor(h*.81);assert(delta(b.subarray(start),result.subarray(start))>.001,'missing wet sill reflection');}
    }
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='crimsonRose'){
    for(const part of ['hero','stem','orb','leaves','petals','rose-optics','floor']){
     const miss={...media};delete miss[e.id+'-'+part+'.webp'];
     assert(delta(b,frame(loud,1.2,miss))>.001,part+' absent from the dome');
    }
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(['clayLofi','vinylSpectrum','dashboardPulse','retroMountains','lightningWave','balletLight','mobiusLoop','cellularWave','desertResonance','inkDragon','neonPiano','palmSunset','smokeCircle','pigmentTide','neonWanderer','sakuraNight','amberTurntable','blueSpeaker','monochromeRain','amberOwl'].includes(e.scene)){
    for(const part of e.parts){
     const miss={...media};delete miss[e.id+'-'+part+'.webp'];
     const backup=e.scene==='neonWanderer'&&['figure','sleeve'].includes(part);
     const normal={...media};
     if(backup){delete normal['wanderer.glb'];delete miss['wanderer.glb'];}
     assert(delta(backup?frame(loud,1.2,normal):b,frame(loud,1.2,miss))>.001,e.id+' hidden layer '+part);
    }
    render(g,p,m,loud,1.2,w,h,media,{preview:true});
    assert.equal(digest(raw(g)),digest(b),e.id+' preview/export mismatch');
   }
   if(e.scene==='smokeCircle'){
    // The ring has no autonomous smoke layer.
    const withoutSmoke={...media};delete withoutSmoke[e.id+'-fx.webp'];
    assert(delta(a,frame(quiet,1.2,withoutSmoke))===0,'Smoke should be disabled');
    const noJets={...media};delete noJets[e.id+'-jets.webp'];
    assert(delta(b,frame(loud,1.2,noJets))>.001,'Spectrum plume tips missing');
   }
   // Abrupt motion check at actual 60 Hz timestamps, without musical transients.
   let prev=frame(quiet,1),max=0;for(let j=1;j<=12;j++){const k=frame(quiet,1+j/60);max=Math.max(max,delta(prev,k));prev=k;}
   assert(max<4.5,e.id+' abrupt autonomous motion '+max);
   // Regression: every declared caption uses the common editor's appearance settings.
   // A blank string is intentional and must not restore a default caption.
   if(e.scene==='neonPiano'){
    const baseline=frame(loud,1.2);
    for(const key of ['title']){
     const original=m[key];
     m[APPEARANCE]={text:{[key]:{opacity:0}}};
     const hidden=frame(loud,1.2);assert(delta(baseline,hidden)>.001,e.id+' '+key+' opacity ignored '+w+'x'+h);
     delete m[APPEARANCE];m[key]='';assert(digest(frame(loud,1.2))===digest(hidden),e.id+' '+key+' blank caption must stay hidden');m[key]=original;
     m[APPEARANCE]={text:{[key]:{opacity:45}}};const dim=frame(loud,1.2);assert(delta(dim,baseline)>.001&&delta(dim,hidden)>.001,e.id+' '+key+' partial opacity ignored');
     for(const style of [{size:150},{x:12},{y:30}]){
      m[APPEARANCE]={text:{[key]:style}};assert(delta(frame(loud,1.2),baseline)>.001,e.id+' '+key+' editor setting ignored '+JSON.stringify(style));
     }
     delete m[APPEARANCE];m[key]='EDITED '+original;assert(delta(frame(loud,1.2),baseline)>.001,e.id+' '+key+' text edit ignored');m[key]=original;
    }
    m[APPEARANCE]={text:{title:{opacity:0},artist:{opacity:0}}};
    const hiddenBoth=frame(loud,1.2);assert(delta(baseline,hiddenBoth)>.001,e.id+' both captions not hidden');
    render(g,p,m,loud,1.2,w,h,media,{preview:true});assert.equal(digest(raw(g)),digest(hiddenBoth),e.id+' preview/export text appearance mismatch');delete m[APPEARANCE];
    // Same locale, timestamp, signal and all-fields opacity scenario as the failed full catalog test.
    const originals={title:m.title,artist:m.artist};m.title=m.artist='Әнші Ғажап Құнды әуен';
    const catalogSignal={...emptySignal(),bass:.9,energy:.8,beat:1,mid:.65,high:.7,onset:.9,bands:new Float32Array(64).fill(.7),wave:Float32Array.from({length:64},(_,i)=>Math.sin(i*.5)*.6)};
    const captioned=frame(catalogSignal,1);m[APPEARANCE]={text:{title:{opacity:0},artist:{opacity:0}}};
    assert(!captioned.equals(frame(catalogSignal,1)),e.id+' '+w+'x'+h+' t=1 no field style reaction');
    delete m[APPEARANCE];Object.assign(m,originals);
   }
   // Equal timestamps on 30 and 60 FPS export paths.
   assert.equal(digest(frame(loud,33/30)),digest(frame(loud,66/60)));
  }
  const bench=new Canvas(938,524),g=bench.getContext('2d'),start=performance.now();
  for(let i=0;i<8;i++)render(g,p,m,loud,i/60,938,524,media);
  raw(g);timing.push([e.id,(performance.now()-start)/8]);
  console.log(e.id+' four formats, per-band response, animation and seek PASS');
 }
 console.log(JSON.stringify({scenes:timing.length,frames,assets,totalBytes,localRenderMs:timing.map(([id,ms])=>[id,Math.round(ms*10)/10])}));
}finally{await child.stop();rmSync(home,{recursive:true,force:true});}
