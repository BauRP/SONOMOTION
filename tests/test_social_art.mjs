import {loadBeamTitleAssets} from './beam_title_asset.mjs';
import {loadThunderAssets} from './thunder_asset.mjs';
import {loadNeonDanceAssets} from './neon_dance_asset.mjs';
import {loadFilmDollsAssets} from './film_dolls_asset.mjs';
import {loadAlienChamberAssets} from './alien_chamber_asset.mjs';
import {loadVioletAssets} from './violet_assets.mjs';
import {readRaster} from './raster_snapshot.mjs';
import {installBitmapCanvasSources,loadMissingReviewImages} from './review_bitmap.mjs';
import {loadVinylAssets} from './vinyl_assets.mjs';
import {loadCyanCrowdArt} from './cyan_crowd_art.mjs';
import {loadRetroArt} from './retro_art.mjs';
import {loadDigitalFloorArt} from './digital_floor_art.mjs';
import {loadNeonHexAssets} from './neon_hex_assets.mjs';
import {BLUE_ROCK_ASSET,loadBlueRockArt} from './blue_rock_asset.mjs';
import {loadMysticAssets} from './mystic_assets.mjs';
import {STORM_ASSET,loadStormArt} from './storm_asset.mjs';
import {ALPINE_ASSET,loadAlpineArt} from './alpine_asset.mjs';
import {MOONLIT_ASSET,loadMoonlitArt} from './moonlit_asset.mjs';
import {MIDNIGHT_ASSET,loadMidnightArt} from './midnight_asset.mjs';
import {MOON_DRIFT_ASSET,loadMoonDriftArt} from './moon_drift_asset.mjs';
import {NIGHT_DRIVE_ASSET,loadNightDriveArt} from './night_drive_asset.mjs';
import {TURBINE_ATLAS_ASSET,loadTurbineAtlas} from './turbine_atlas_asset.mjs';
import {SILVER_ORBIT_ASSET,loadSilverOrbitAsset} from './silver_orbit_asset.mjs';
import {HUD_BACKGROUND_ASSET,loadHudBackground} from './hud_background_asset.mjs';
import {CLUB_DRIVER_ASSET,loadClubDriver} from './club_driver_asset.mjs';
import {SUNSET_WATER_ASSET,loadSunsetWater} from './sunset_water_asset.mjs';
import {CHROME_DJ_ASSET,loadChromeDjArt} from './chrome_dj_asset.mjs';
import {LAKE_PERSON_ASSET,loadLakePersonAsset} from './lake_person_asset.mjs';
import {CHRISTMAS_ART_ASSET,loadChristmasArt} from './christmas_art_asset.mjs';
import {CASSETTE_ASSET,loadCassetteAsset} from './cassette_asset.mjs';
import {loadDarkWatersAssets} from './dark_waters_assets.mjs';
import {BACKSTAGE_ASSET,loadBackstageAsset} from './backstage_asset.mjs';
// Render the actual production scenes in the two new formats at quiet and loud moments.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {render,emptySignal,clubPhotoLayout,hudCoverLayout,hudCaptionBoxes,haloLayout,sunsetDeckLayout,radioLayout,cassetteShellGeometry,glitchTitleLayout,stageCaptionBoxes,walkCreditBoxes,walkLyricLayout,avatarCaptionBox,miamiCaptionBoxes,glitchCreditBox} from '../web/engine.js';
const {Canvas,FontLibrary,Image,loadImage}=createRequire(import.meta.url)('skia-canvas');
const bitmapSources=installBitmapCanvasSources(Canvas,Image),reviewImages=new Map();
const home=mkdtempSync(join(tmpdir(),'sono-art-'));
const child=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('../server.py',import.meta.url)),'--no-browser'],{env:{...process.env,SONOMOTION_HOME:home},stdio:['ignore','pipe','inherit']});
const out='social-art-review';mkdirSync(out,{recursive:true});
const fits=(w,h,b)=>assert(b.x-b.w/2>=-1e-7&&b.x+b.w/2<=w+1e-7&&b.y-b.h/2>=-1e-7&&b.y+b.h/2<=h+1e-7,JSON.stringify(b));
try{
 const [chunk]=await once(child.stdout,'data'),base=chunk.toString().trim().replace(/\/$/,'');
 const {presets}=await(await fetch(base+'/api/presets')).json();assert.equal(presets.length,46);assert(!presets.some(p=>p.id==='13-skull'||p.scene==='skull'));
 const backstageImage=await loadBackstageAsset(base,presets.find(p=>p.id==='17-backstage'));
 const darkWatersImages=await loadDarkWatersAssets(base,presets.find(p=>p.id==='19-dark-waters'));
 const cassetteImage=await loadCassetteAsset(base,presets.find(p=>p.id==='09-cassette'));
 const lakePersonImage=await loadLakePersonAsset(base,presets.find(p=>p.id==='14-lake'));
 const christmasArtImage=await loadChristmasArt(base,presets.find(p=>p.id==='15-christmas'));
 const chromeDjArt=await loadChromeDjArt(base,presets.find(p=>p.id==='23-chrome-dj'));
 const sunsetWaterImage=await loadSunsetWater(base,presets.find(p=>p.id==='02-sunset'));
 const clubDriverImage=await loadClubDriver(base,presets.find(p=>p.id==='04-club'));
 const hudBackgroundImage=await loadHudBackground(base,presets.find(p=>p.id==='06-hud'));
 const silverOrbitImage=await loadSilverOrbitAsset(base,presets.find(p=>p.id==='22-silver-orbit'));
 const turbineAtlas=await loadTurbineAtlas(base,presets.find(p=>p.id==='24-turbine-corridor'));
 const nightDriveArt=await loadNightDriveArt(base,presets.find(p=>p.id==='25-night-drive'));
 const moonDriftArt=await loadMoonDriftArt(base,presets.find(p=>p.id==='26-moon-drift'));
 const midnightArt=await loadMidnightArt(base,presets.find(p=>p.id==='27-midnight-lyrics'));
 const moonlitArt=await loadMoonlitArt(base,presets.find(p=>p.id==='28-moonlit-resonance'));
 const alpineArt=await loadAlpineArt(base,presets.find(p=>p.id==='29-alpine-resonance'));
 const stormArt=await loadStormArt(base,presets.find(p=>p.id==='30-storm-haze'));
 const mysticAssets=await loadMysticAssets(base,presets.find(p=>p.id==='31-mystic-candle'));
 const rockArt=await loadBlueRockArt(base,presets.find(p=>p.id==='32-blue-rock'));
 const hexAssets=await loadNeonHexAssets(base,presets.find(p=>p.id==='33-neon-hex'));
 const retroAssets=await loadRetroArt(base,presets.find(p=>p.id==='34-retro-lights'));
 const violetPreset=presets.find(p=>p.id==='38-violet-orbit'),violetMedia=await loadVioletAssets(base,violetPreset);
 const alienMedia=await loadAlienChamberAssets(base,presets.find(p=>p.id==='41-alien-chamber'));
  const filmMedia=await loadFilmDollsAssets(base,presets.find(p=>p.id==='42-film-dolls'));
  const beamMedia=await loadBeamTitleAssets(base,presets.find(p=>p.id==='45-beam-title'));
  const thunderMedia=await loadThunderAssets(base,presets.find(p=>p.id==='44-thunder-letters'));
  const danceMedia=await loadNeonDanceAssets(base,presets.find(p=>p.id==='43-neon-dance'));
 const quiet=emptySignal(),loud=emptySignal();Object.assign(loud,{bass:.86,sub:.75,mid:.62,high:.73,energy:.81,beat:.95,onset:.8,rhythm:.7,duration:180});loud.bands.fill(.67);loud.wave=Float32Array.from({length:64},(_,i)=>Math.sin(i*.45)*.7);
 const cover=new Canvas(200,200),g=cover.getContext('2d'),grad=g.createLinearGradient(0,0,200,200);grad.addColorStop(0,'#0b4368');grad.addColorStop(1,'#ec9067');g.fillStyle=grad;g.fillRect(0,0,200,200);g.fillStyle='#f5d09f';g.beginPath();g.arc(100,79,44,0,Math.PI*2);g.fill();g.fillStyle='#162638';g.fillRect(35,139,130,46);
 for(const [w,h] of [[720,720],[1080,1080],[720,900],[1080,1350]]){
  const photo=clubPhotoLayout(w,h);assert(photo.x>=0&&photo.x+photo.w<=w&&photo.y>=0&&photo.panelY+photo.panelH<=h);
  const hud=hudCoverLayout(w,h),caps=hudCaptionBoxes(w,h,true);assert(hud.py-hud.iw/2>=0);assert(hud.py+hud.iw/2+hud.iw*.91*.51<caps.title.y-caps.title.h/2); assert(caps.track.y+caps.track.h/2<h*.68);
  const halo=haloLayout(w,h);assert(halo.r*1.15<Math.min(w,h)/2);
  const deck=sunsetDeckLayout(w,h);assert(deck.bw<w&&deck.reflectionStart<h&&deck.reflectionEnd>deck.reflectionStart);
  const radio=radioLayout(w,h);assert(radio.bw<w&&radio.cy-radio.bh*.735>0&&radio.hy<h);
  const tape=cassetteShellGeometry(w,h);assert(tape.x>0&&tape.x+tape.bw+tape.dx<w&&tape.y-tape.dy>0&&tape.y+tape.bh+tape.tilt+tape.taper<h);
  for(const b of [...Object.values(stageCaptionBoxes(w,h)),walkLyricLayout(w,h),...Object.values(walkCreditBoxes(w,h)),...Object.values(miamiCaptionBoxes(w,h)),avatarCaptionBox(w,h),glitchTitleLayout(w,h),glitchCreditBox(w,h)])fits(w,h,b);
 }
 let samples=0;
 for(const [name,w,h] of [['square',320,320],['social',320,400]]){
  for(let i=0;i<presets.length;i++){
   const p=presets[i],m=Object.fromEntries(p.texts.map(f=>[f.id,f.type==='lyrics'?'[00:00.00] Әуен / Music / Музыка':f.default||'Әуен / Music']));
   const im=Object.fromEntries((p.images||[]).map(f=>[f.id,cover]));if(p.id==='45-beam-title')Object.assign(im,beamMedia);if(p.id==='17-backstage')im[BACKSTAGE_ASSET]=backstageImage;if(p.id==='19-dark-waters')Object.assign(im,darkWatersImages);if(p.id==='09-cassette')im[CASSETTE_ASSET]=cassetteImage;if(p.id==='14-lake')im[LAKE_PERSON_ASSET]=lakePersonImage;if(p.id==='15-christmas')im[CHRISTMAS_ART_ASSET]=christmasArtImage;if(p.id==='23-chrome-dj')im[CHROME_DJ_ASSET]=chromeDjArt;if(p.id==='02-sunset')im[SUNSET_WATER_ASSET]=sunsetWaterImage;if(p.id==='04-club')im[CLUB_DRIVER_ASSET]=clubDriverImage;if(p.id==='06-hud')im[HUD_BACKGROUND_ASSET]=hudBackgroundImage;if(p.id==='22-silver-orbit'){delete im.cover;delete im.background;im[SILVER_ORBIT_ASSET]=silverOrbitImage;}if(p.id==='24-turbine-corridor')im[TURBINE_ATLAS_ASSET]=turbineAtlas;if(p.id==='25-night-drive')im[NIGHT_DRIVE_ASSET]=nightDriveArt;if(p.id==='26-moon-drift')im[MOON_DRIFT_ASSET]=moonDriftArt;if(p.id==='27-midnight-lyrics')im[MIDNIGHT_ASSET]=midnightArt;if(p.id==='28-moonlit-resonance')im[MOONLIT_ASSET]=moonlitArt;if(p.id==='29-alpine-resonance')im[ALPINE_ASSET]=alpineArt;if(p.id==='30-storm-haze')im[STORM_ASSET]=stormArt;if(p.id==='31-mystic-candle')Object.assign(im,mysticAssets);if(p.id==='32-blue-rock'){delete im.cover;im[BLUE_ROCK_ASSET]=rockArt;}if(p.id==='33-neon-hex'){delete im.cover;Object.assign(im,hexAssets);}if(p.id==='34-retro-lights')Object.assign(im,retroAssets);if(p.id==='38-violet-orbit')Object.assign(im,violetMedia);if(p.id==='41-alien-chamber')Object.assign(im,alienMedia);if(p.id==='42-film-dolls')Object.assign(im,filmMedia);if(p.id==='43-neon-dance')Object.assign(im,danceMedia);if(p.id==='44-thunder-letters')Object.assign(im,thunderMedia);
   await loadMissingReviewImages(base,p,im,loadImage,reviewImages);
   const frame=new Canvas(w,h),ctx=frame.getContext('2d'),sheet=new Canvas(w*2,h+24),sc=sheet.getContext('2d');sc.fillStyle='#141820';sc.fillRect(0,0,w*2,h+24);
   ctx.reset();render(ctx,p,m,quiet,.8,w,h,im);sc.drawImage(frame,0,24);
   ctx.reset();render(ctx,p,m,loud,2.4,w,h,im);sc.drawImage(frame,w,24);samples+=2;
   sc.font='12px sans-serif';sc.fillStyle='#fff';sc.fillText(p.id+' | quiet',8,16);sc.fillText('beat | '+name,w+8,16);
   const jpg=sheet.toBufferSync('jpg',{quality:.73});writeFileSync(join(out,name+'-'+p.id+'.jpg'),jpg);
   // Short chunks allow direct review through the CI log without relying on
   // an external image hosting service.
   const data=jpg.toString('base64');for(let offset=0;offset<data.length;offset+=3000)console.log('ARTFRAME '+name+'-'+p.id+' '+offset+' '+data.slice(offset,offset+3000));
  }
 }
 // Full landscape view of the current lake scene, independently of the social format.
 const lake=presets.find(p=>p.id==='14-lake');assert(lake);
 const landscape=new Canvas(1076,604),lg=landscape.getContext('2d'),lm={artist:'artist name',track:'Song Name'};
 for(const [time,sig] of [[0,quiet],[2,quiet],[4,loud],[6,loud],[8,loud],[9,loud],[12,quiet],[14,loud],[17,loud]]){render(lg,lake,lm,sig,time,1076,604,{[LAKE_PERSON_ASSET]:lakePersonImage});writeFileSync(join(out,'landscape-14-lake-'+time+'.png'),landscape.toBufferSync('png'));}
 for(const [ww,hh] of [[604,1076],[720,720],[720,900]]){const lc=new Canvas(ww,hh),lg2=lc.getContext('2d');render(lg2,lake,lm,quiet,3,ww,hh,{});const a=lc.toBufferSync('png');render(lg2,lake,lm,quiet,3.6,ww,hh,{});assert(!a.equals(lc.toBufferSync('png')));render(lg2,lake,lm,quiet,3,ww,hh,{});assert(a.equals(lc.toBufferSync('png')));}
 const fontCss=readFileSync(new URL('../web/style.css',import.meta.url),'utf8'),embedded=fontCss.match(/@font-face\{font-family:'Bad Script';src:url\(data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/);assert(embedded);const fontFile=join(home,'BadScript.ttf');writeFileSync(fontFile,Buffer.from(embedded[1],'base64'));FontLibrary.use('Bad Script',[fontFile]);
 // Compare visible neon ink against the same frame without lettering,
 // independently on both sides of both lines, with the production font.
 const miami=presets.find(p=>p.id==='07-miami');assert(miami);
 for(const [mw,mh] of [[1076,604],[604,1076],[720,720],[720,900]]){
  const mc=new Canvas(mw,mh),mg=mc.getContext('2d');
  for(const [time,sig] of [[0,quiet],[4,loud],[8,loud],[14,loud]]){
   render(mg,miami,{artist:'',track:''},sig,time,mw,mh,{});
   const blank=readRaster(mg,0,0,mw,mh).data;
   render(mg,miami,{artist:'Artist Name',track:'Song Name'},sig,time,mw,mh,{});
   const ink=readRaster(mg,0,0,mw,mh).data;
   const boxes=miamiCaptionBoxes(mw,mh,1+.012*(sig.bass||0));
   for(const box of Object.values(boxes))for(const side of [-1,1]){
    let n=0;
    const xa=Math.max(0,Math.floor(side<0?box.x-box.w/2:box.x)),xb=Math.min(mw,Math.ceil(side<0?box.x:box.x+box.w/2));
    const ya=Math.max(0,Math.floor(box.y-box.h/2)),yb=Math.min(mh,Math.ceil(box.y+box.h/2));
    for(let yy=ya;yy<yb;yy++)for(let xx=xa;xx<xb;xx++){const k=(yy*mw+xx)*4;if(ink[k]+ink[k+1]+ink[k+2]>blank[k]+blank[k+1]+blank[k+2]+75&&ink[k]+ink[k+1]+ink[k+2]>590)n++;}
    assert(n>15,'Miami missing visible caption ink '+mw+'x'+mh+' '+time+' '+side);
   }
   if(mw===1076)writeFileSync(join(out,'landscape-07-miami-'+time+'.png'),mc.toBufferSync('png'));
  }
 }
 const prism=presets.find(p=>p.id==='12-prism');assert(prism);
 for(const [ww,hh] of [[1074,602],[602,1074],[720,720],[720,900]]){
  const pc=new Canvas(ww,hh),pg=pc.getContext('2d'),pm={title:'MUSIC',artist:'Author Name',track:'Song Name'};
  for(const [time,sig] of [[0,quiet],[1,loud],[4,loud],[8,loud],[12,loud],[15,quiet]]){
   render(pg,prism,pm,sig,time,ww,hh,{});
   if(ww===1074)writeFileSync(join(out,'landscape-12-prism-'+time+'.png'),pc.toBufferSync('png'));
  }
 }
 const cassette=presets.find(p=>p.id==='09-cassette');assert(cassette);
 for(const [mw,mh] of [[1074,604],[604,1074],[720,720],[720,900]]){
  const cc=new Canvas(mw,mh),cg=cc.getContext('2d'),cm={artist:'ARTIST NAME',track:'Song Name'};
  for(const [time,sig] of [[1,quiet],[5,loud],[10,loud],[13,quiet]]){
   render(cg,cassette,cm,sig,time,mw,mh,{});
   const png=cc.toBufferSync('png');assert(png.length>5000);
   if(mw===1074)writeFileSync(join(out,'landscape-09-cassette-'+time+'.png'),png);
  }
 }
 const winter=presets.find(p=>p.id==='15-christmas');assert(winter);const wm={title:'Christmas',subtitle:'Wish'};
 for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,winter,wm,sig,time,1076,604,{[CHRISTMAS_ART_ASSET]:christmasArtImage});writeFileSync(join(out,'landscape-15-christmas-'+time+'.png'),landscape.toBufferSync('png'));}
 const snow=presets.find(p=>p.id==='16-snow-forest');assert(snow);for(const [time,sig] of [[0,quiet],[1,loud],[3,loud],[5,loud],[8,loud],[10,quiet],[12,loud],[14,loud],[15,quiet]]){render(lg,snow,{title:'Snow - Lofi Chill Viz'},sig,time,1076,604,{});writeFileSync(join(out,'landscape-16-snow-forest-'+time+'.png'),landscape.toBufferSync('png'));}
 const back=presets.find(p=>p.id==='17-backstage');assert(back);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,back,{artist:'AUTHOR NAME',title:'SONG NAME',extra:'REMIX'},{...sig,duration:63},time,1076,604,{[BACKSTAGE_ASSET]:backstageImage});writeFileSync(join(out,'landscape-17-backstage-'+time+'.png'),landscape.toBufferSync('png'));}
 const elec=presets.find(p=>p.id==='18-electric');assert(elec);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,elec,{title:'SONOMOTION',subtitle:'VISUALIZER'},sig,time,1076,604,{});writeFileSync(join(out,'landscape-18-electric-'+time+'.png'),landscape.toBufferSync('png'));}
 const dark=presets.find(p=>p.id==='19-dark-waters');assert(dark);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,dark,{title:'DARK WATERS',subtitle:'MUSIC VISUALIZER'},sig,time,1076,604,darkWatersImages);writeFileSync(join(out,'landscape-19-dark-waters-'+time+'.png'),landscape.toBufferSync('png'));}
 const white=presets.find(p=>p.id==='20-white-relief');assert(white);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,white,{title:'SONG NAME',artist:'ARTIST NAME'},{...sig,duration:166},time,1076,604,{});writeFileSync(join(out,'landscape-20-white-relief-'+time+'.png'),landscape.toBufferSync('png'));}
 const amber=presets.find(p=>p.id==='21-amber-tunnel');assert(amber);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,amber,{artist:'Author Name',track:'Song Name'},sig,time,1076,604,{});writeFileSync(join(out,'landscape-21-amber-tunnel-'+time+'.png'),landscape.toBufferSync('png'));}
 const silver=presets.find(p=>p.id==='22-silver-orbit');assert(silver);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,silver,{artist:'Author Name',track:'Song Name'},{...sig,duration:216},time,1076,604,{[SILVER_ORBIT_ASSET]:silverOrbitImage});writeFileSync(join(out,'landscape-22-silver-orbit-'+time+'.png'),landscape.toBufferSync('png'));}
 const dj=presets.find(p=>p.id==='23-chrome-dj');assert(dj);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,dj,{},{...sig,duration:92},time,1076,604,{[CHROME_DJ_ASSET]:chromeDjArt});writeFileSync(join(out,'landscape-23-chrome-dj-'+time+'.png'),landscape.toBufferSync('png'));}
 const turbine=presets.find(p=>p.id==='24-turbine-corridor');assert(turbine);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,turbine,{artist:'Artist Name',track:'ACCELERATE'},{...sig,duration:255},time,1076,604,{[TURBINE_ATLAS_ASSET]:turbineAtlas});writeFileSync(join(out,'landscape-24-turbine-corridor-'+time+'.png'),landscape.toBufferSync('png'));}
 const drive=presets.find(p=>p.id==='25-night-drive');assert(drive);for(const [time,sig] of [[2,quiet],[8,loud],[14,loud]]){render(lg,drive,{artist:'ARTIST NAME',track:'NIGHT DRIVE'},{...sig,duration:36},time,1076,606,{[NIGHT_DRIVE_ASSET]:nightDriveArt});writeFileSync(join(out,'landscape-25-night-drive-'+time+'.png'),landscape.toBufferSync('png'));}
 const drift=presets.find(p=>p.id==='26-moon-drift');assert(drift);for(const time of [4,8,11,14,17,23,26,29,32]){render(lg,drift,{artist:'AUTHOR NAME',track:'SONG NAME'},{...loud,duration:36},time,1074,608,{[MOON_DRIFT_ASSET]:moonDriftArt});writeFileSync(join(out,'landscape-26-moon-drift-'+time+'.png'),landscape.toBufferSync('png'));}
 const midnight=presets.find(p=>p.id==='27-midnight-lyrics');assert(midnight);for(const time of [1,4.5,6,7,9,10,11.5,13,14.5]){render(lg,midnight,{artist:'AUTHOR NAME',track:'Song Name',title:'Music after midnight',lyrics:'[00:00.00]\n[00:04.00] A city full of lights\n[00:06.80] Follow the rhythm\n[00:08.60] Into the night\n[00:09.80]\n[00:11.00] A road into the night\n[00:13.60] Another road'},{...loud,duration:36},time,1082,604,{[MIDNIGHT_ASSET]:midnightArt});writeFileSync(join(out,'landscape-27-midnight-lyrics-'+time+'.png'),landscape.toBufferSync('png'));}
 const moonlit=presets.find(p=>p.id==='28-moonlit-resonance');assert(moonlit);for(const [time,sig] of [[1,quiet],[2,loud],[4,loud],[6,loud],[8,loud],[10,loud],[12,loud],[14,loud]]){render(lg,moonlit,{title:'MUSIC IN THE NIGHT'},{...sig,duration:36},time,1080,606,{[MOONLIT_ASSET]:moonlitArt});writeFileSync(join(out,'landscape-28-moonlit-resonance-'+time+'.png'),landscape.toBufferSync('png'));}
 const alpine=presets.find(p=>p.id==='29-alpine-resonance');assert(alpine);for(const [time,sig] of [[1,quiet],[3,loud],[4,quiet],[5.6,loud],[8,loud],[10.4,loud],[13.6,loud],[14.4,loud],[15,loud]]){render(lg,alpine,{title:'DISTANT LIGHT',subtitle:'NEW HORIZONS'},{...sig,duration:23},time,1072,600,{[ALPINE_ASSET]:alpineArt});writeFileSync(join(out,'landscape-29-alpine-resonance-'+time+'.png'),landscape.toBufferSync('png'));}
 const storm=presets.find(p=>p.id==='30-storm-haze');assert(storm);for(const [time,sig] of [[0,quiet],[1.73,loud],[3,quiet],[5.59,loud],[6.99,loud],[8,quiet],[10.31,loud],[11.18,loud],[14.67,loud],[15.37,quiet]]){render(lg,storm,{title:'SONOMOTION'},sig,time,1076,604,{[STORM_ASSET]:stormArt});writeFileSync(join(out,'landscape-30-storm-haze-'+time+'.png'),landscape.toBufferSync('png'));}
 const candle=presets.find(p=>p.id==='31-mystic-candle');assert(candle);for(const [time,sig] of [[0,quiet],[2,loud],[4.12,loud],[6.15,loud],[7.12,loud],[8,quiet],[9.31,loud],[11.64,loud],[12.74,loud],[14.63,loud]]){render(lg,candle,{title:'SONOMOTION - MYSTIC CANDLE'},sig,time,1078,602,mysticAssets);writeFileSync(join(out,'landscape-31-mystic-candle-'+time+'.png'),landscape.toBufferSync('png'));}
 const rock=presets.find(p=>p.id==='32-blue-rock');assert(rock);for(const [time,sig] of [[0,quiet],[2,loud],[4,quiet],[6,loud],[8,quiet],[10.65,loud],[12,quiet],[13.31,loud],[16.4,loud]]){render(lg,rock,{artist:'AUTHOR NAME',track:'SONG NAME'},sig,time,1074,604,{[BLUE_ROCK_ASSET]:rockArt});writeFileSync(join(out,'landscape-32-blue-rock-'+time+'.png'),landscape.toBufferSync('png'));}
 const hex=presets.find(p=>p.id==='33-neon-hex');assert(hex);for(const [time,sig] of [[0,quiet],[2,loud],[4,quiet],[6,loud],[8,quiet],[10,loud],[12,quiet],[14,loud]]){render(lg,hex,{artist:'ARTIST NAME',track:'SONG NAME'},sig,time,1082,604,hexAssets);writeFileSync(join(out,'landscape-33-neon-hex-'+time+'.png'),landscape.toBufferSync('png'));}
 const retro=presets.find(p=>p.id==='34-retro-lights');assert(retro);for(const [time,sig] of [[0,loud],[1,quiet],[2,loud],[5,quiet],[7,loud],[10,loud],[12,quiet],[14,loud]]){render(lg,retro,{track:'RETRO LIGHTS',artist:'Music Visualizer'},sig,time,1076,604,{});writeFileSync(join(out,'landscape-34-retro-lights-'+time+'.png'),landscape.toBufferSync('png'));}
 const vinyl=presets.find(p=>p.id==='35-sunset-vinyl');assert(vinyl);const vm=Object.fromEntries(vinyl.texts.map(f=>[f.id,f.default])),vinylMedia=await loadVinylAssets(base,vinyl);for(const [time,sig] of [[0,quiet],[.7,loud],[1.2,quiet],[2,loud],[4,quiet],[6,loud],[10,quiet],[15,loud]]){render(lg,vinyl,vm,{...sig,duration:161},time,1072,604,vinylMedia);writeFileSync(join(out,'landscape-35-sunset-vinyl-'+time+'.png'),landscape.toBufferSync('png'));}
 const crimson=presets.find(p=>p.id==='36-crimson-vinyl');assert(crimson);const cm=Object.fromEntries(crimson.texts.map(f=>[f.id,f.default])),crimsonMedia=await loadVinylAssets(base,crimson);for(const [time,sig] of [[0,quiet],[1,loud],[2,quiet],[4,loud],[6,quiet],[8,loud],[10,quiet],[14,loud]]){render(lg,crimson,cm,{...sig,duration:174},time,1066,604,crimsonMedia);writeFileSync(join(out,'landscape-36-crimson-vinyl-'+time+'.png'),landscape.toBufferSync('png'));}
 const cyan=presets.find(p=>p.id==='37-cyan-crowd');assert(cyan);const cyanImages=await loadCyanCrowdArt(base,cyan);for(const [time,sig] of [[0,quiet],[.73,loud],[2,quiet],[4.4,loud],[7.4,loud],[9.5,quiet],[11.7,loud],[14.8,quiet]]){render(lg,cyan,{artist:'AUTHOR NAME',track:'Song Name'},sig,time,1078,604,cyanImages);writeFileSync(join(out,'landscape-37-cyan-crowd-'+time+'.png'),landscape.toBufferSync('png'));}
 const violet=violetPreset;assert(violet);const vc=new Canvas(1080,604),vg=vc.getContext('2d');for(const [time,sig] of [[0,loud],[.67,quiet],[2.67,loud],[4,loud],[6.67,loud],[7.5,loud],[10,quiet],[12.67,loud],[14.6,loud]]){render(vg,violet,{artist:'Author Name',track:'Song Name'},sig,time,1080,604,violetMedia);writeFileSync(join(out,'landscape-38-violet-orbit-'+time+'.png'),vc.toBufferSync('png'));}
 const digital=presets.find(p=>p.id==='40-digital-floor');assert(digital);const digitalMedia=await loadDigitalFloorArt(base,digital);const dc=new Canvas(1280,720),dg=dc.getContext('2d');for(const [time,sig] of [[0,loud],[2,quiet],[4,loud],[6,loud],[10,loud],[15,quiet]]){render(dg,digital,{track:'Song Name'},sig,time,1280,720,digitalMedia);writeFileSync(join(out,'landscape-40-digital-floor-'+time+'.png'),dc.toBufferSync('png'));}
 const santa=presets.find(p=>p.id==='39-santa-beat');assert(santa);const santaMedia=await loadMissingReviewImages(base,santa,{},loadImage,reviewImages);const sc=new Canvas(1082,604),sg=sc.getContext('2d');for(const [time,sig] of [[0,loud],[.67,quiet],[2,loud],[4,loud],[6,loud],[7.5,loud],[10,quiet],[12,loud],[14,loud],[15.6,loud]]){render(sg,santa,{title:'AUTHOR NAME - SONG NAME'},sig,time,1082,604,santaMedia);writeFileSync(join(out,'landscape-39-santa-beat-'+time+'.png'),sc.toBufferSync('png'));}
 const film=presets.find(p=>p.id==='42-film-dolls');assert(film);const fc=new Canvas(1280,720),fg=fc.getContext('2d');for(const [time,sig] of [[0,quiet],[2,loud],[4,quiet],[6,loud],[10,loud],[15,quiet]]){render(fg,film,{track:'SONG NAME',artist:'Artist'},sig,time,1280,720,filmMedia);writeFileSync(join(out,'landscape-42-film-dolls-'+time+'.png'),fc.toBufferSync('png'));}
 const alien=presets.find(p=>p.id==='41-alien-chamber');assert(alien);const ac=new Canvas(1280,720),ag=ac.getContext('2d');for(const [time,sig] of [[0,quiet],[2,loud],[4,quiet],[6,loud],[10,loud],[15,quiet]]){render(ag,alien,{},sig,time,1280,720,alienMedia);writeFileSync(join(out,'landscape-41-alien-chamber-'+time+'.png'),ac.toBufferSync('png'));}
 assert.equal(samples,presets.length*4);console.log('Social artwork: '+samples+' rendered samples plus landscape frames, 4 full-size geometry sets PASS');
}finally{child.kill();rmSync(home,{recursive:true,force:true});console.log('Native artwork bitmap source statistics',bitmapSources.stats());bitmapSources.restore();}
