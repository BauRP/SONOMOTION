// Build independent WebP artwork from original generated production atlases.
// Usage: node scripts/prepare_collection_art.mjs <atlas-directory>
// Source coordinates match the inspected atlas composition, not screenshot art.
// Requires sharp for these offline authoring operations; runtime has no dependency.
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
import {readdir,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dir=resolve(process.argv[2]||'../generated_images');
const pages={
 detail:['exec-089eb91e-e618-43ed-90a0-2776c247c20d.png',900,600],
 floors:['exec-83d613dc-6789-44ed-b0d3-385438c7c3e3.png',900,450],
 japan:['exec-4216204c-1760-482b-ace4-e26ad8591c9a.png',900,600],
 myth:['exec-05310c8b-0d53-4000-ad05-9069b1928dc2.png',900,600],
 portraits:['exec-125eb90d-0cf6-4eda-ac6f-7b0fdea28d84.png',900,600],
 nature:['exec-76c1bf96-341e-4afa-87df-e671381d440a.png',900,600],
 tech:['exec-554a2884-0496-4e40-8d36-e08c1cd587c1.png',900,450],
};
const artwork=[
 ['47-ink-sakura','japan',[1,1,449,198],{hero:[451,1,646,169],branch:[646,83,746,158],flower:[755,84,825,145],petal:[836,111,864,138]}],
 ['52-sakura-katana','japan',[1,201,449,399],{hero:[452,211,896,385,0,[[451,362],[554,318],[571,303],[591,305],[889,211],[896,231],[608,337],[594,358],[463,385],[450,375]]],branch:[451,200,790,300,0,[[451,200],[790,200],[790,242],[718,248],[652,273],[542,284],[451,302]]],flower:[611,330,671,385],flower2:[674,332,727,385],flower3:[729,332,784,380],petal:[797,322,824,350],petal2:[825,336,853,367]}],
 ['55-ink-samurai','japan',[1,401,449,599],{hero:[451,401,555,599],scarf:[567,443,738,523],grass:[699,436,827,593],grass2:[823,481,898,593]}],
 ['49-moon-wolf','myth',[1,1,449,198],{hero:[451,0,792,198,.14],detail:[794,17,890,82]}],
 ['50-ice-dragon','myth',[1,200,449,399],{hero:[451,201,780,398,.13],detail:[780,204,899,268,0,null,'silver'],detail2:[788,269,899,336,0,null,'silver'],detail3:[765,337,899,399,0,null,'silver']}],
 ['51-shattered-world','myth',[1,401,449,599],{hero:[456,402,656,599],fragment:[659,404,795,490],fragment2:[646,499,760,590],fragment3:[792,434,842,523],fragment4:[848,403,899,467]}],
 ['54-silk-echo','portraits',[1,1,449,198],{hero:[451,0,653,199,.14,[[451,0],[606,0],[629,43],[619,79],[612,103],[608,123],[633,146],[653,190],[653,200],[451,200]]],ribbon:[628,2,899,126,0,null,'silver'],ribbon2:[638,102,899,199,0,[[638,134],[705,110],[749,125],[785,118],[819,105],[899,102],[899,200],[638,200]],'silver']}],
 ['56-violet-headphones','portraits',[1,201,449,399],{hero:[451,200,725,399,.09,null,'hair-zone'],hair:[723,205,898,399,0,null,'lavender']}],
 ['61-crimson-rose','portraits',[1,401,449,599],{hero:[451,400,599,599],leaf:[628,419,736,502],leaf2:[752,414,858,501],petal:[597,507,671,577],petal2:[675,512,743,577],petal3:[747,512,817,577]}],
 ['53-moon-mountains','nature',[1,1,449,198],{cloud:[452,2,727,76,0,null,'silver'],cloud2:[620,48,899,133,0,null,'silver'],cloud3:[466,115,817,198,0,null,'silver']}],
 ['57-lantern-lake','nature',[1,201,449,399],{lantern:[482,208,592,298],lantern2:[618,206,731,299],lantern3:[756,206,866,298],branch:[475,298,875,398],branch2:[475,315,688,390]}],
 ['60-rain-window','nature',[1,401,449,599],{lantern:[461,400,566,592],lantern2:[581,400,659,594],lantern3:[681,400,761,595],drop:[789,447,829,502]}],
 ['48-film-projector','tech',[1,1,449,152],{hero:[480,1,709,152],reel:[723,1,875,152]}],
 ['58-dj-deck','tech',[1,154,449,289],{hero:[452,158,794,284],wheel:[791,157,886,213],wheel2:[800,214,898,273]}],
 ['59-neon-coupe','tech',[1,292,449,449],{hero:[452,299,807,444],lamp:[808,334,897,367]}],
];
async function cut(page,rect,destination,key){
 const [filename,refW,refH]=pages[page];const file=resolve(dir,filename),{width,height}=await sharp(file).metadata(),[x0,y0,x1,y1,fade=0]=rect;
 const polygon=rect[5];
 const inside=(px,py)=>{if(!polygon)return true;let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [ax,ay]=polygon[i],[bx,by]=polygon[j];if((ay>py)!==(by>py)&&px<(bx-ax)*(py-ay)/(by-ay)+ax)yes=!yes;}return yes;};
 const x=Math.round(x0/refW*width),y=Math.round(y0/refH*height),right=Math.round(x1/refW*width),bottom=Math.round(y1/refH*height),w=right-x,h=bottom-y;
 let source=sharp(file).extract({left:x,top:y,width:w,height:h}).removeAlpha();
 if(!key){await source.webp({quality:89,effort:5}).toFile(destination);return;}
 const {data,info}=await source.raw().toBuffer({resolveWithObject:true}),rgba=Buffer.alloc(w*h*4);let lx=w,ly=h,rx=0,by=0;
 // Estimate green-screen coverage from chroma excess and recover edge colors.
 // No threshold on luminance: dark body pixels, fine mane and pale highlights survive.
 for(let i=0;i<w*h;i++){
  let r=data[i*info.channels],g=data[i*info.channels+1],b=data[i*info.channels+2],mx=Math.max(r,b),ex=g-mx;
  let alpha=1-Math.max(0,Math.min(1,(ex-12)/160));
  if(g>100&&g>r*1.5&&g>b*1.5&&ex>75)alpha=Math.min(alpha,Math.max(0,(185-ex)/110));
  if(ex>8){g=Math.min(g,mx+4);if(alpha<.94&&alpha>.035){r=Math.min(255,r/Math.max(.64,alpha));b=Math.min(255,b/Math.max(.64,alpha));}}
  if(fade&&i/w/h>1-fade){const f=Math.max(0,Math.min(1,(1-i/w/h)/fade));alpha*=f*f*(3-2*f);}
  if(rect[6]&&(rect[6]!=='hair-zone'||(i%w)/w>.55)){const lum=.22*r+.65*g+.13*b;if(rect[6]==='silver'){r=Math.min(255,lum*.87+10);g=Math.min(255,lum*.96+12);b=Math.min(255,lum*1.14+16);}else{r=Math.min(255,lum*.99+8);g=Math.min(255,lum*.85+6);b=Math.min(255,lum*1.17+14);}}
  if(alpha<.025||!inside((x+i%w)/width*refW,(y+Math.floor(i/w))/height*refH))alpha=0;
  const j=i*4;rgba[j]=r;rgba[j+1]=g;rgba[j+2]=b;rgba[j+3]=Math.round(alpha*255);
  if(alpha>.055){const xx=i%w,yy=Math.floor(i/w);lx=Math.min(lx,xx);rx=Math.max(rx,xx);ly=Math.min(ly,yy);by=Math.max(by,yy);}
 }
 if(lx>rx||ly>by)throw Error('Empty cutout '+destination);
 lx=Math.max(0,lx-2);ly=Math.max(0,ly-2);rx=Math.min(w-1,rx+2);by=Math.min(h-1,by+2);
 await sharp(rgba,{raw:{width:w,height:h,channels:4}}).extract({left:lx,top:ly,width:rx-lx+1,height:by-ly+1}).webp({quality:94,alphaQuality:100,effort:5}).toFile(destination);
}
for(const [id,page,bg,parts] of artwork){
 await cut(page,bg,resolve(root,'web',id+'-bg.webp'),false);
 for(const [part,rect] of Object.entries(parts))await cut(page,rect,resolve(root,'web',id+'-'+part+'.webp'),true);
 console.log(id,Object.keys(parts).length+1,'layers');
}

const extras=[
 ['52-sakura-katana','detail','floor',[1,401,449,599],false],
 ['55-ink-samurai','detail','cloak',[451,0,807,198,0,[[451,0],[602,0],[656,66],[768,89],[809,125],[780,192],[451,200]]],true],
 ['57-lantern-lake','detail','branch3',[246,1,445,117],true],
 ['57-lantern-lake','detail','branch4',[1,1,150,132],true],
 ['57-lantern-lake','detail','flower',[306,120,398,197],true],
 ['53-moon-mountains','floors','water',[1,1,449,224],false],
 ['57-lantern-lake','floors','water',[451,1,899,224],false],
 ['60-rain-window','floors','floor',[1,226,449,449],false],
 ['61-crimson-rose','floors','floor',[451,226,899,449],false],
 ['58-dj-deck','detail','button',[26,223,114,308],true],
 ['58-dj-deck','detail','button2',[127,223,215,308],true],
 ['58-dj-deck','detail','button3',[226,223,313,308],true],
 ['58-dj-deck','detail','knob',[19,313,86,384],true],
 ['58-dj-deck','detail','fader',[336,216,385,379],true],
 ['59-neon-coupe','detail','building',[458,205,572,392],true],
 ['59-neon-coupe','detail','building2',[577,210,681,392],true],
 ['59-neon-coupe','detail','building3',[690,215,786,392],true],
 ['59-neon-coupe','detail','building4',[789,207,899,392],true],
 ['59-neon-coupe','detail','floor',[451,401,899,599],false]
];
for(const [id,page,part,rect,key] of extras)await cut(page,rect,resolve(root,'web',id+'-'+part+'.webp'),key);
