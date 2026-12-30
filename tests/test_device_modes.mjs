// Exercise the actual preview scheduler with a deterministic frame clock.
// The graphics mock counts allocations and transfers, it cannot test drivers.
import {configureMeshGPU,meshGPUEnabled} from '../web/expansion_scenes.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);}
assert(!/setInterval\(\(\)=>scan/.test(src));
let timer,calls=0;
const catalog={document:{hidden:false},info:{},scanTask:null,exporting:false,resettingProject:false,
 scan:async()=>{calls++;return true;},clearTimeout(){timer=null;},setTimeout(fn){timer=fn;return 1;}};
runInNewContext(part('let libraryDirty=',"window.addEventListener('focus',()=>{if(info"),catalog);
for(let i=0;i<30;i++)catalog.libraryChanged();
await timer();assert.equal(calls,1);
catalog.exporting=true;catalog.libraryChanged();await timer();assert.equal(calls,1);
catalog.exporting=false;await catalog.flushLibrary();assert.equal(calls,2);
catalog.scanTask=Promise.resolve();catalog.libraryChanged();await timer();catalog.scanTask=null;await timer();assert.equal(calls,3);
let now=1,draws=0,blits=0,deleted=0,lost;
const noop=()=>{},controls={},handlers={};
const gl={createTexture:()=>({}),createFramebuffer:()=>({}),bindTexture:noop,texParameteri:noop,bindFramebuffer:noop,
 framebufferTexture2D:noop,texImage2D:noop,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,NO_ERROR:0,getError:()=>0,
 blitFramebuffer(){blits++;},isContextLost:()=>false,deleteTexture(){deleted++;},deleteFramebuffer:noop,getExtension:()=>null};
const app={configureMeshGPU,selected:null,advanced:{hardware:'auto',webgl:true,encoder:'auto'},desktopBridge:true,info:{advancedPreferences:{hardware:'auto'}},
 audio:{addEventListener(k,fn){handlers[k]=fn;}},cv:{width:960,height:540,style:{},after:noop},ctx:{drawImage(){draws++;}},
 performance:{now:()=>now},snapshotPending:false,frameTime:0,editedPreviewDirty:false,tr:x=>x,$:id=>controls[id]??={},
 document:{createElement(){return {style:{},setAttribute:noop,remove:noop,addEventListener(k,f){lost=f;},getContext(k){return k==='2d'?{canvas:this}:gl;}};}}};
runInNewContext(part('let scaler=null','function draw(force='),app);
app.syncHardware();assert(meshGPUEnabled());
assert.equal(app.previewTarget(false),app.ctx);
for(let i=0;i<12;i++){now+=60;app.previewTarget(false);}
const small=app.previewTarget(false).canvas;
assert.deepEqual([small.width,small.height],[768,432]);
app.presentScaled(small);assert.equal(blits,1);
lost();assert.equal(app.cv.style.display,'');assert.equal(deleted,1);
app.presentScaled(small);assert.equal(draws,1);
handlers.pause();assert.equal(app.previewTarget(true),app.ctx);
assert.equal(small.width,1);
app.selected={scene:'cyanCrowd'};
for(let i=0;i<24;i++){now+=60;app.previewTarget(false);}
const reduced=app.previewTarget(false).canvas;
assert.deepEqual([reduced.width,reduced.height],[480,270]);
handlers.pause();app.selected=null;
app.advanced.hardware='cpu';app.syncHardware();assert(!meshGPUEnabled());assert(controls.encoderMode.disabled);
assert.equal(controls.encoderMode.value,'cpu');
app.advanced.hardware='auto';
for(let i=0;i<50;i++){app.syncHardware();app.freeScaler();}
assert.equal(deleted,51);
console.log('Catalog events, pending export, adaptive scaling, WebGL loss and cleanup PASS');
