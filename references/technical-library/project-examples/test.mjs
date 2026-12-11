import assert from 'node:assert/strict';
import {spectrumGeometry,waveGeometry,beatVisuals,frequencyVisuals} from './audio-geometry.mjs';
import {flowParticles,trailGeometry,cameraPose} from './motion-geometry.mjs';
import {colorEffect} from './color-effects.mjs';
const a=[0,.25,.75,1],b=[1,.75,.25,0];
for(const kind of ['bars','mirror','circle','half','rays','grid','waterfall'])assert.equal(spectrumGeometry(a,kind,[b]).length,4);
assert.equal(spectrumGeometry(a,'bars')[3].y1,0);
assert.equal(spectrumGeometry(a,'mirror')[3].y0,0);
assert.equal(spectrumGeometry(a,'grid')[3].cells.filter(p=>p.lit).length,16);
assert.deepEqual(spectrumGeometry(a,'waterfall',[b])[0].levels,[1,0]);
for(const kind of ['oscilloscope','stereo','ribbon','contour','lissajous'])assert.equal(waveGeometry(a,b,kind).length,4);
assert.equal(waveGeometry(a,b,'surface',[b]).length,2);
assert.notDeepEqual(waveGeometry(a,b,'stereo'),waveGeometry(a,a,'stereo'));
assert(beatVisuals(0,1).bassScale>beatVisuals(1,1).bassScale);
assert(beatVisuals(.2,1).ring.radius>beatVisuals(0,1).ring.radius);
assert.equal(beatVisuals(1,1).particles[0].opacity,0);
const left=Array(512).fill(0),right=left.slice();left[2]=1;right[100]=1;
const f=frequencyVisuals(left,right,48000,1024,1);assert(f.left[0]>0&&f.right[0]===0&&f.right[2]>0);
const flows=['jet','spiral','orbit','attract','repel','swarm','wind'];
for(const kind of flows){const p=flowParticles(kind,.5,24);assert.deepEqual(p,flowParticles(kind,.5,24));assert.notDeepEqual(p,flowParticles(kind,0,24));assert(p.every(q=>q.x>=0&&q.x<1&&q.y>=0&&q.y<1));}
assert.equal(new Set(flows.map(k=>JSON.stringify(flowParticles(k,.5,16)))).size,7);
const path=t=>[Math.sin(t),Math.cos(t)];
for(const kind of ['comet','stroke','ribbon','doubleHelix','afterglow','headlights']){const p=trailGeometry(kind,2,path);assert.equal(p.length,['doubleHelix','headlights'].includes(kind)?2:1);assert.equal(p[0].length,40);assert.equal(p[0].at(-1).alpha,0);}
assert(cameraPose('push',4).eye[2]<cameraPose('push',0).eye[2]);assert(cameraPose('pull',4).eye[2]>cameraPose('pull',0).eye[2]);
for(const kind of ['push','pull','orbit','follow','flyover','beatAngle','handheld'])assert(cameraPose(kind,2,[1,2,3],.6).eye.every(Number.isFinite));
assert.notDeepEqual(cameraPose('beatAngle',2,[0,0,0],1),cameraPose('beatAngle',2,[0,0,0],0));
for(const kind of ['duotone','hueShift','movingBoundary','interference','colorTrail','selective','hero'])assert(colorEffect(kind,[.2,.4,.9],{x:.7,t:2,mask:1}).every(v=>v>=0&&v<=1));
assert.deepEqual(colorEffect('hero',[.2,.4,.9],{mask:1}),[.2,.4,.9]);assert.equal(new Set(colorEffect('hero',[.2,.4,.9],{mask:0})).size,1);
console.log('SONOMOTION reference algorithm smoke tests PASS');
