import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {loadImage,FontLibrary}=createRequire(import.meta.url)('skia-canvas');
let registered=false;
function registerBeamFonts(){
 if(registered)return;
 const font=fileURLToPath(new URL('../web/fonts/oswald.ttf',import.meta.url));
 if(existsSync(font)){FontLibrary.use('SonoFont-oswald',[font]);assert(FontLibrary.has('SonoFont-oswald'));}
 else assert(!process.env.CI,'Run python prepare_fonts.py oswald before native review');
 if(!FontLibrary.has('Bad Script')){const css=readFileSync(new URL('../web/style.css',import.meta.url),'utf8'),embedded=css.match(/@font-face\{font-family:'Bad Script';src:url\(data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/);assert(embedded,'Embedded script font');const home=mkdtempSync(join(tmpdir(),'sono-beam-font-')),path=join(home,'BadScript.ttf');writeFileSync(path,Buffer.from(embedded[1],'base64'));FontLibrary.use('Bad Script',[path]);assert(FontLibrary.has('Bad Script'));process.once('exit',()=>rmSync(home,{recursive:true,force:true}));}
 registered=true;
}
export async function loadBeamTitleAssets(base,preset){
 registerBeamFonts();
 assert.equal(preset?.id,'45-beam-title');assert.deepEqual(preset.texts.map(f=>f.id),['artist','title']);
 const expected=["beam-title-floor.png","beam-title-metal.png","beam-title-rays.png","beam-title-spectrum.png","beam-stage.webp"];assert.deepEqual(preset.assets,expected);
 return Object.fromEntries(await Promise.all(expected.map(async name=>{const r=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));assert(r.ok,name);const im=await loadImage(Buffer.from(await r.arrayBuffer()));const size={'beam-title-floor.png':[512,256],'beam-title-metal.png':[256,128],'beam-title-rays.png':[384,288],'beam-title-spectrum.png':[64,32],'beam-stage.webp':[1672,941]}[name];assert.deepEqual([im.width,im.height],size,name);return [name,im];})));
}
