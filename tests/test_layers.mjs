import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {render,emptySignal,layerMotion,rhythmEnvelope,signalAt} from '../web/engine.js';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
const quiet=emptySignal(),loud=emptySignal();
loud.bass=.8;loud.high=.4;loud.bands[1]=.2;loud.bands[2]=.8;
const layer={type:'light',x:.5,y:.5,w:.5,h:.5,color:'#42caff',blend:'screen',opacity:.2,signal:'bass',scaleGain:.1,modulations:{scale:{channel:'bass',gain:.5},opacity:{channel:'high',gain:.5},moveX:{channel:'band',band:[1,2],gain:.2}}};
const m=layerMotion(layer,loud,0);
assert(Math.abs(m.scale-1.4)<1e-6&&Math.abs(m.opacity-.4)<1e-6&&Math.abs(m.x-.1)<1e-6);
const legacy=layerMotion({signal:'bass',scaleGain:.5},loud,0);assert(Math.abs(legacy.scale-1.4)<1e-6);
const p={scene:'layers',layers:[{type:'background',gradient:[{at:0,color:'#101020'},{at:1,color:'#684051'}]},layer,{type:'text',text:'Әнші',color:'#ffffff',y:.75,w:.8,size:.05}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,p,{},quiet,1,w,h);const a=c.toBufferSync('png');render(ctx,p,{},loud,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,p,{},loud,1,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Independent layer audio reactions, gradients and deterministic 16:9/9:16: PASS');

assert.equal(rhythmEnvelope(0,{confidence:1,periodFrames:60}),0);
assert.equal(rhythmEnvelope(.4,null),.4);
assert(rhythmEnvelope(.4,{confidence:1,periodFrames:60})>.4);
assert(rhythmEnvelope(.4,{confidence:1,periodFrames:20})<.4);
const packet={n:1,stride:71,frames:new Float32Array(71),wave:new Float32Array(64),tempo:{confidence:1,periodFrames:60}};
packet.frames[70]=.25;const sig=signalAt(packet,0);assert.equal(sig.beat,.25);assert.equal(sig.rhythm,.5);
assert.equal(layerMotion({signal:'rhythm',scaleGain:.4},sig,0).scale,1.2);
console.log('Rhythm envelope preserves original beat and works in preset reactions');
