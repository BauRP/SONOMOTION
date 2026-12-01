import assert from 'node:assert/strict';
import {activeLyric,layerText,fmtTime} from '../web/engine.js';
const l='[offset:250]\n[00:01.00][00:04.00] Әнші\n[00:02.00] Мир\n[00:05.00]';
assert.equal(activeLyric(l,1),'');assert.equal(activeLyric(l,1.25),'Әнші');assert.equal(activeLyric(l,3),'Мир');assert.equal(activeLyric(l,4.25),'Әнші');assert.equal(activeLyric(l,6),'');assert.equal(activeLyric(l,1.5),'Әнші');assert.equal(activeLyric('[00:01] Hello',2),'Hello');assert.equal(activeLyric(l,4.5),'Әнші');assert.equal(activeLyric('',3),'');console.log('LRC multiple timestamps, offset, seeking and cache invalidation: PASS');

const preset={texts:[{id:'words',type:'lyrics'},{id:'title'}]},model={words:l,title:'[00:01] literal'};
assert.equal(layerText(preset,{field:'words'},model,1.25),'Әнші');
assert.equal(layerText(preset,{field:'words'},model,6),'');
assert.equal(layerText(preset,{field:'title'},model,2),'[00:01] literal');
for(let i=0;i<12;i++)assert.equal(activeLyric('[00:01] line '+i,2),'line '+i);
assert.equal(layerText(preset,{field:'words'},model,3),'Мир');
console.log('External lyric fields, literal text and multi-source cache: PASS');

for(const [t,expected] of [[0,'0:00'],[3599.9,'59:59'],[3600,'1:00:00'],[3661.2,'1:01:01'],[21599,'5:59:59'],[21600,'6:00:00'],[NaN,'0:00'],[Infinity,'0:00'],[-1,'0:00']])assert.equal(fmtTime(t),expected);
console.log('Unified clock for short and multi-hour compositions: PASS');
