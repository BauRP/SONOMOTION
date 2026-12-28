import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startTestServer} from './test_server_process.mjs';
import {photoTargets,crimsonVinylLayout,clubPhotoLayout,prismLayout} from '../web/engine.js';
const home=mkdtempSync(join(tmpdir(),'sono-photo-')),server=startTestServer(home);
try{
 const {presets}=await (await fetch(await server.ready+'/api/presets')).json();
 const scenes=presets.filter(p=>p.images?.length);
 let count=0;
 for(const short of [720,1080]){
  const long=short*16/9;
  for(const [w,h] of [[long,short],[short,long],[short,short],[short,short*1.25]]){
   for(const p of scenes)for(const {id} of p.images){
    const [a]=photoTargets(p,id,w,h);
    assert.notEqual(a.role,'custom',p.id+' '+id);
    assert([a.width,a.height].every(n=>Number.isInteger(n)&&n>0));
    const ratio=(x,y)=>assert(Math.abs(a.width/a.height-x/y)<.003,p.id+' '+id);
    if(a.shape==='circle')ratio(1,1);
    if(id==='background'){
     if(p.scene==='crimsonVinyl'){
      const {portrait,wide}=crimsonVinylLayout(w,h);
      ratio(portrait.w,portrait.h);
      assert.equal(a.role,wide?'right':'behind');
     }else if(p.scene==='prism')ratio(w,prismLayout(w,h).hy);
     else if(p.scene==='silverOrbit')ratio(w,h*1.15);
     else ratio(w,h);
    }else if(p.scene==='club'){
     const rect=clubPhotoLayout(w,h);ratio(rect.w,rect.h);
    }else if(p.scene==='blueRock')ratio(656,344);
    else if(p.scene==='neonHex')ratio(2,1.8);
    else ratio(1,1);
    count++;
   }
  }
 }
 assert(scenes.length>=13&&count>=136);
 const p={scene:'layers',layers:[{type:'image',field:'logo',w:.5,h:.5,portrait:{aspectRatio:1,shape:'circle'}},{type:'image',field:'logo',w:1,h:1}]};
 assert.deepEqual(photoTargets(p,'logo',1080,1920).map(a=>a.width/a.height),[1,9/16]);
 assert.equal(photoTargets(p,'logo',1080,1920)[0].shape,'circle');
 console.log('PASS',scenes.length,'presets,',count,'field sizes + custom layers');
}finally{await server.stop();rmSync(home,{recursive:true,force:true});}
