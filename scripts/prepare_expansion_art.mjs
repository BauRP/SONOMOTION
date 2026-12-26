// Convert original generated source sheets (not reference screenshots) into keyed sprite atlases.
// Usage: NODE_PATH=... node scripts/prepare_expansion_art.mjs ../generated_images
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {writeFile,copyFile} from 'node:fs/promises';
import {EXPANSION_SCENES,EXPANSION_COUNTS} from '../web/expansion_scenes.js';
const sharp=createRequire(import.meta.url)('sharp'),dir=resolve(process.argv[2]||'../generated_images'),web=resolve('web');
const sheets={
 bg1:['ea66695a-cb48-4db8-aae4-4242ad928931',2,2],bg2:['ccb63abb-5e85-471d-9ef4-28d063f965dd',2,2],bg3:['1196cd6d-5278-4531-b434-449d64aab9dd',2,2],bg4:['4a09af7b-f85f-4686-a065-36be8c22e08d',2,2],bg5:['dd65282d-0090-4991-9d2e-2bf74e678783',2,2],
 p1:['66077eca-e43f-412d-bb0a-513fa0d6bccb',4,3],p2:['6e792670-331d-421f-b163-16382e1a051d',4,3],p3:['ead7b356-e678-4311-84bf-cdd83847c506',4,3],p4:['492fb114-845e-4f0e-971c-5e34d64b1161',3,3],p5:['fc285645-bdff-4167-b596-573c326323f7',4,3],p6:['d6ede261-d9f9-4984-916e-c7fec8050e40',3,3],p7:['b35c4ce1-5c06-402a-bb0f-2e1843491e2a',3,3],p8:['cffa301b-5a3e-4914-8d24-0504541987dc',3,2],p9:['e40b762e-73cc-4023-b5e5-268a51cba24d',4,3],
 // The smoke source actually has six rows: select ten of each color.
 smoke:['5c8fb045-2426-460f-80a6-9eeb29f10790',6,6],clouds:['73054c13-4bfa-4a9a-a57e-21366dbc13be',5,3],steam:['f64aa5a7-f4ba-4bec-a999-deb88fba8083',5,4],floor:['0fdc410b-2ad7-4579-a73c-b56a0278d069',2,4],sparks:['19049f8d-e24c-4756-bd57-4081a60d8102',4,3],rig:['7459fd9f-bcdc-422a-85a0-c90b180d3062',4,3],facades:['5fc719ed-74da-442f-9d5d-3dc3c7d272a1',2,2],keys:['4b9a874f-4cfd-428b-908b-de4dd6e8a64a',5,4]
};
const list=(k,a,b)=>Array.from({length:b-a+1},(_,i)=>[k,a+i]),f=(k,...inds)=>inds.map(i=>[k,i]);
const atlas=[
 [list('p1',0,3),list('steam',0,4)], [[...list('p1',4,11),['p1',4,'head']]], [list('p2',0,5),list('steam',15,19)],[f('p2',8,9,10)],
 [list('p3',0,7),list('steam',5,9)],[list('p3',8,11)],[list('p4',0,5)],[list('p4',6,8)],
 [f('p7',6),[...list('smoke',0,9),...list('smoke',12,21),...list('smoke',24,33)]],
 [list('p5',0,4)],[list('p5',6,11)],[list('p6',0,5)],[ [...list('p6',6,8),...list('p9',0,7)] ],
 [f('p7',0,1,2,8)],[f('p7',3),list('sparks',0,11)],
 [list('p8',0,5),[...list('sparks',8,11),...list('steam',10,14),...f('p8',5),...f('p7',5,4)]],
 [list('clouds',0,14)],[f('p9',8)],[f('p9',9)],[f('p9',10,11)]
];
const floors={62:0,63:1,64:2,67:3,69:4,71:5,76:7,79:6};
const sources={},only=process.argv[3],bounds=JSON.parse(JSON.stringify((await import('../web/expansion_tiles.js')).TILE_BOUNDS));
for(const [k,[uuid,cols,rows]] of Object.entries(sheets)){
 const file=resolve(dir,'exec-'+uuid+'.png'),{width,height}=await sharp(file).metadata();sources[k]={file,width,height,cols,rows};
}
async function cut(k,i,border=3){
 const {file,width,height,cols,rows}=sources[k],x=i%cols,y=Math.floor(i/cols),left=Math.round(x*width/cols)+border,top=(k==='p4'&&i===6?Math.round(.585*height):Math.round(y*height/rows))+border,right=Math.round((x+1)*width/cols)-border,bottom=Math.round((y+1)*height/rows)-border;
 return sharp(file).extract({left,top,width:right-left,height:bottom-top}).removeAlpha();
}
const clamp=x=>Math.min(1,Math.max(0,x));
async function sprite(k,i,variant){
 const {data,info:{width:w,height:h}}=await(await cut(k,i,5)).raw().toBuffer({resolveWithObject:true});
 const out=Buffer.alloc(w*h*4);let left=w,top=h,right=0,bottom=0,area=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=(y*w+x),a=j*3,b=j*4,r=data[a],g=data[a+1],bl=data[a+2],m=Math.max(r,bl),ex=g-m;
  // Chroma key with a soft edge, preserving natural dark green plants and warm objects.
  let alpha=255;if(ex>12&&g>100&&g>m*1.12){const key=clamp((ex-12)/133)*clamp((g-95)/95);alpha=Math.round(255*(1-key));}
  if(g>160&&ex>95)alpha=0;
  if(alpha<9)alpha=0;
  out[b]=r;out[b+1]=g>m+12&&alpha<245?Math.min(g,m+12):g;out[b+2]=bl;out[b+3]=alpha;
  if(alpha>35){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);area++;}
 }
 // Adjacent cell bleed was visible on the owl's eye mask; remove it before packing.
 if(k==='p4'&&i===3){const limit=top+Math.round((bottom-top)*.55);for(let y=limit+1;y<h;y++)for(let x=0;x<w;x++)out[(y*w+x)*4+3]=0;bottom=limit;}
 if(k==='p1'&&i===4){const hh=Math.round((bottom-top)*.13);if(variant==='head')bottom=top+hh;else top+=hh;}
 if(area<60)throw Error('Empty sprite '+k+':'+i+' '+area);
 // For head alternatives, keep hair/face and neck, not the shoulders in the portrait sheet.
 if(k==='p1'&&[5,6,7].includes(i))bottom=top+Math.round((bottom-top)*.56);
 return sharp(out,{raw:{width:w,height:h,channels:4}}).extract({left,top,width:right-left+1,height:bottom-top+1}).png().toBuffer();
}
async function pack(id,part,refs){
 const count=refs.length,side=count>16?240:count>8?300:count>4?360:420,cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols),width=cols*side,height=rows*side;
 const composite=[],rects=[];
 for(let j=0;j<count;j++){const [k,i,variant]=refs[j],png=await sprite(k,i,variant),{data,info}=await sharp(png).resize(side-12,side-12,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true}),left=j%cols*side+Math.floor((side-info.width)/2),top=Math.floor(j/cols)*side+Math.floor((side-info.height)/2);rects.push([left,top,info.width,info.height]);composite.push({input:data,left,top});}
 if(count!==EXPANSION_COUNTS[id][part])throw Error(id+' count '+part);
 await sharp({create:{width,height,channels:4,background:'#00000000'}}).composite(composite).webp({quality:91,alphaQuality:100,effort:5}).toFile(resolve(web,id+'-'+part+'.webp'));bounds[id][part]=rects;
}
for(let n=0;n<EXPANSION_SCENES.length;n++){
 const e=EXPANSION_SCENES[n],id=e.id;if(only&&id!==only)continue;
 if(e.scene==='clayLofi'){await import('./prepare_clay.mjs');continue;}
 if(e.scene==='neonWanderer'){await import('./prepare_neon_gate.mjs');continue;}
 if(e.scene==='sakuraNight'){await import('./prepare_sakura_lake.mjs');continue;}
 if(e.scene==='amberTurntable'){await import('./prepare_amber.mjs');continue;}
 if(e.scene==='blueSpeaker'){await import('./prepare_bass.mjs');continue;}
 if(e.scene==='monochromeRain'){await import('./prepare_noir.mjs');continue;}
 if(e.scene==='amberOwl'){await import('./prepare_owl.mjs');continue;}
 if(e.scene==='pigmentTide'){await import('./prepare_pigment.mjs');continue;}
 if(e.scene==='smokeCircle'){await import('./prepare_smoke.mjs');continue;}
 if(e.scene==='palmSunset'){await import('./prepare_palm.mjs');continue;}
 if(e.scene==='neonPiano'){await import('./prepare_piano.mjs');continue;}
 if(e.scene==='inkDragon'){await import('./prepare_ink_dragon.mjs');continue;}
 if(e.scene==='desertResonance'){await import('./prepare_desert.mjs');continue;}
 if(e.scene==='cellularWave'){await import('./prepare_gel.mjs');continue;}
 if(e.scene==='mobiusLoop'){await import('./prepare_mobius.mjs');continue;}
 if(e.scene==='balletLight'){await import('./prepare_dance.mjs');continue;}
 if(e.scene==='retroMountains'){await import('./prepare_sunset.mjs');continue;}
 if(e.scene==='dashboardPulse'){await import('./prepare_dashboard.mjs');continue;}
 if(e.scene==='vinylSpectrum'){await import('./prepare_groove.mjs');continue;}
 bounds[id]={};
 await(await cut('bg'+(1+Math.floor(n/4)),n%4,3)).resize(1120,630,{fit:'cover'}).webp({quality:90,effort:5}).toFile(resolve(web,id+'-bg.webp'));
 if(e.parts.includes('floor'))await(await cut('floor',floors[62+n],3)).resize(920,420,{fit:'cover'}).webp({quality:87,effort:4}).toFile(resolve(web,id+'-floor.webp'));
 await pack(id,'atlas',atlas[n][0]);if(e.parts.includes('fx'))await pack(id,'fx',atlas[n][1]);
 if(e.parts.includes('facade'))await pack(id,'facade',n===1?f('facades',0,1):f('facades',2,3));
 if(e.parts.includes('keys'))await pack(id,'keys',list('keys',0,19));
 if(e.parts.includes('rig'))await pack(id,'rig',list('rig',0,11));
 if(e.parts.includes('logo'))await copyFile(resolve(web,'56-violet-headphones-logo.webp'),resolve(web,id+'-logo.webp'));
 console.log(id,'prepared',Object.entries(bounds[id]).map(([k,a])=>k+':'+a.length).join(' '));
}
await writeFile(resolve(web,'expansion_tiles.js'),'// Generated sprite cell rectangles [x,y,w,h]. Original independent image layers.\nexport const TILE_BOUNDS=Object.freeze('+JSON.stringify(bounds,null,1)+');\n');
