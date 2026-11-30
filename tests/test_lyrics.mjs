import assert from 'node:assert/strict';
import {activeLyric} from '../web/engine.js';
const l='[offset:250]\n[00:01.00][00:04.00] Әнші\n[00:02.00] Мир\n[00:05.00]';
assert.equal(activeLyric(l,1),'');assert.equal(activeLyric(l,1.25),'Әнші');assert.equal(activeLyric(l,3),'Мир');assert.equal(activeLyric(l,4.25),'Әнші');assert.equal(activeLyric(l,6),'');assert.equal(activeLyric(l,1.5),'Әнші');assert.equal(activeLyric('[00:01] Hello',2),'Hello');assert.equal(activeLyric(l,4.5),'Әнші');assert.equal(activeLyric('',3),'');console.log('LRC multiple timestamps, offset, seeking and cache invalidation: PASS');
